import { DocumentRepository, ListDocumentsParams, ListDocumentsResult } from '@/repositories/document.repository';
import { StorageRepository } from '@/repositories/storage.repository';
import { CompressionService } from '@/services/compression.service';
import { generateStoragePath } from '@/lib/upload/generate-path';
import { validateFileConstraints } from '@/lib/upload/validate-file';
import { getExtensionFromFilename } from '@/lib/upload/mime';
import { hashBufferSHA256 } from '@/lib/utils/hash';
import { DocumentRow, DocumentFileType } from '@/types/database';
import { ValidationError, StorageError, DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { FILE_TYPES, DOCUMENT_STATUS } from '@/lib/constants/upload';

export interface UploadDocumentResult {
  document: DocumentRow;
  signedUrl?: string;
  isDuplicate: boolean;
}

export class DocumentService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly storageRepo: StorageRepository,
    private readonly compressionService: CompressionService
  ) {}

  /**
   * Orchestrates complete document upload pipeline with transactional rollback and duplicate detection.
   */
  async uploadDocument(
    userId: string,
    file: File,
    specifiedType?: DocumentFileType
  ): Promise<UploadDocumentResult> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // 1. Validation
    const validation = validateFileConstraints(file);
    if (!validation.isValid) {
      throw new ValidationError(validation.error || 'Invalid file constraints.');
    }

    // 2. Compress image if applicable
    const compressionResult = await this.compressionService.process(file);
    const targetFile = compressionResult.file;
    const arrayBuffer = await targetFile.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // 3. File integrity & SHA-256 Hash
    const sha256Hash = hashBufferSHA256(fileBuffer);
    const mimeType = targetFile.type || 'application/octet-stream';
    const extension = getExtensionFromFilename(targetFile.name);

    logger.info('Upload validation & hashing completed', {
      module: 'DocumentService',
      operation: 'uploadDocument',
      requestId,
      userId,
      filename: targetFile.name,
      sha256: sha256Hash,
      originalSizeBytes: compressionResult.originalSizeBytes,
      compressedSizeBytes: compressionResult.compressedSizeBytes,
      compressionRatioPercent: compressionResult.compressionRatioPercent,
    });

    // 4. Idempotent Duplicate Detection (Scoped strictly to authenticated user)
    const existingDuplicate = await this.documentRepo.findByHash(userId, sha256Hash);
    if (existingDuplicate) {
      logger.info('Idempotent duplicate document detected for user', {
        module: 'DocumentService',
        operation: 'uploadDocument',
        requestId,
        userId,
        existingDocumentId: existingDuplicate.id,
        sha256: sha256Hash,
      });

      let signedUrl: string | undefined;
      if (existingDuplicate.file_path && !existingDuplicate.file_path.startsWith('http')) {
        signedUrl = await this.storageRepo.createSignedUrl(existingDuplicate.file_path, 3600);
      }

      return {
        document: existingDuplicate,
        signedUrl,
        isDuplicate: true,
      };
    }

    // 5. Generate deterministic storage path
    const { storagePath, uniqueFilename } = generateStoragePath(userId, targetFile.name);

    // 6. Storage Upload
    const storageStartTime = Date.now();
    const uploadResult = await this.storageRepo.uploadFile(storagePath, fileBuffer, mimeType);
    const storageLatency = Date.now() - storageStartTime;

    // 7. Database Persistence with Transactional Rollback
    const dbStartTime = Date.now();
    let createdDocument: DocumentRow;

    const inferredType: DocumentFileType = specifiedType || (
      extension === 'pdf' ? FILE_TYPES.CERTIFICATE : FILE_TYPES.OTHER
    );

    try {
      createdDocument = await this.documentRepo.insert({
        user_id: userId,
        file_path: uploadResult.path,
        file_type: inferredType,
        original_filename: targetFile.name,
        status: DOCUMENT_STATUS.PENDING,
        extracted_fields: {
          original_filename: targetFile.name,
          stored_filename: uniqueFilename,
          extension,
          mime_type: mimeType,
          size_bytes: targetFile.size,
          sha256: sha256Hash,
          upload_source: 'web_dropzone',
          owner_id: userId,
          storage_bucket: 'documents',
          storage_path: uploadResult.path,
          compression_ratio_percent: compressionResult.compressionRatioPercent,
        },
      });
    } catch (dbError) {
      // TRANSACTION ROLLBACK: Delete uploaded storage file to prevent orphaned objects
      logger.error('Database insertion failed during upload. Executing storage rollback cleanup.', {
        module: 'DocumentService',
        operation: 'uploadDocument',
        requestId,
        userId,
        storagePath,
        error: dbError,
      });

      try {
        await this.storageRepo.deleteFile(storagePath);
      } catch (rollbackErr) {
        logger.error('Failed to cleanup storage object during rollback execution', {
          module: 'DocumentService',
          operation: 'uploadDocument',
          storagePath,
          rollbackErr,
        });
      }

      throw new DatabaseError(
        `Failed to register document metadata. Storage cleanup executed.`,
        dbError
      );
    }

    const databaseLatency = Date.now() - dbStartTime;

    // 8. Generate lazy signed preview URL
    const signedUrl = await this.storageRepo.createSignedUrl(createdDocument.file_path, 3600);

    // 9. Reserved Pipeline Dispatcher Extension Point for Module 3
    this.dispatchToPipelinePlaceholder(createdDocument);

    logger.info('Document ingestion pipeline completed successfully', {
      module: 'DocumentService',
      operation: 'uploadDocument',
      requestId,
      userId,
      documentId: createdDocument.id,
      storageLatency,
      databaseLatency,
      totalDurationMs: Date.now() - startTime,
    });

    return {
      document: createdDocument,
      signedUrl,
      isDuplicate: false,
    };
  }

  /**
   * Ingests a portfolio link document record.
   */
  async createPortfolioLink(
    userId: string,
    url: string,
    title: string
  ): Promise<DocumentRow> {
    const createdDocument = await this.documentRepo.insert({
      user_id: userId,
      file_path: url,
      file_type: FILE_TYPES.PORTFOLIO_LINK,
      original_filename: title,
      status: DOCUMENT_STATUS.PENDING,
      extracted_fields: {
        portfolio_url: url,
        title,
        upload_source: 'web_portfolio_modal',
        owner_id: userId,
      },
    });

    this.dispatchToPipelinePlaceholder(createdDocument);
    return createdDocument;
  }

  /**
   * Lists documents for a user with lazy signed URL generation.
   */
  async listDocuments(
    params: ListDocumentsParams
  ): Promise<{ documents: (DocumentRow & { signedUrl?: string })[]; totalCount: number; totalPages: number }> {
    const result = await this.documentRepo.listWithFilters(params);

    const documentsWithUrls = await Promise.all(
      result.documents.map(async (doc) => {
        let signedUrl: string | undefined;
        if (doc.file_path && !doc.file_path.startsWith('http')) {
          try {
            signedUrl = await this.storageRepo.createSignedUrl(doc.file_path, 3600);
          } catch {
            // Silently handle if preview URL fails
          }
        } else if (doc.file_path?.startsWith('http')) {
          signedUrl = doc.file_path;
        }

        return {
          ...doc,
          signedUrl,
        };
      })
    );

    return {
      documents: documentsWithUrls,
      totalCount: result.totalCount,
      totalPages: result.totalPages,
    };
  }

  /**
   * Layered document deletion pipeline.
   * Storage cleanup MUST succeed BEFORE database row removal.
   */
  async deleteDocument(id: string, userId: string): Promise<void> {
    const document = await this.documentRepo.getById(id, userId);
    if (!document) {
      throw new ValidationError('Document not found or access denied.');
    }

    // Delete storage file first if it's not an external portfolio link
    if (document.file_path && !document.file_path.startsWith('http')) {
      await this.storageRepo.deleteFile(document.file_path);
    }

    // Delete database record after storage deletion succeeds
    await this.documentRepo.delete(id, userId);

    logger.info('Document deletion pipeline completed', {
      module: 'DocumentService',
      operation: 'deleteDocument',
      documentId: id,
      userId,
    });
  }

  /**
   * Triggers Module 3 AI Parsing Pipeline automatically upon document ingestion completion.
   */
  private dispatchToPipelinePlaceholder(document: DocumentRow): void {
    logger.info('Document ingestion completed. Dispatching to Module 3 AI Parsing Pipeline', {
      module: 'DocumentService',
      operation: 'dispatchToPipelinePlaceholder',
      documentId: document.id,
      userId: document.user_id,
      status: document.status,
    });

    // Execute parsing asynchronously to avoid blocking client upload HTTP response
    setTimeout(async () => {
      try {
        const { getServerContainer } = await import('@/services/container');
        const container = getServerContainer();
        const parseService = container.getParseService();
        await parseService.parseDocument(document.id, document.user_id);
      } catch (err) {
        logger.error('Asynchronous AI parsing execution failed after upload', {
          module: 'DocumentService',
          operation: 'dispatchToPipelinePlaceholder',
          documentId: document.id,
          err,
        });
      }
    }, 100);
  }

}
