import { DocumentRepository } from '@/repositories/document.repository';
import { StorageRepository } from '@/repositories/storage.repository';
import { GeminiProvider } from '@/lib/ai/providers/gemini-provider';
import { ParserRegistry } from './parsers/parser-registry';
import { PromptBuilderService } from './prompt-builder.service';
import { withRetry } from '@/lib/utils/retry';
import { DocumentRow } from '@/types/database';
import { ParsingError, ValidationError, StorageFetchError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { DOCUMENT_STATUS } from '@/lib/constants/upload';
import { PARSER_VERSION } from '@/lib/constants/ai';

export interface ParseDocumentOptions {
  forceReparse?: boolean;
}

export class ParseService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly storageRepo: StorageRepository,
    private readonly geminiProvider: GeminiProvider,
    private readonly parserRegistry: ParserRegistry,
    private readonly promptBuilder: PromptBuilderService
  ) {}

  /**
   * Orchestrates complete document parsing pipeline.
   */
  async parseDocument(
    documentId: string,
    userId: string,
    options: ParseDocumentOptions = {}
  ): Promise<DocumentRow> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // 1. Fetch document record
    const document = await this.documentRepo.getById(documentId, userId);
    if (!document) {
      throw new ValidationError(`Document with ID "${documentId}" not found or access denied.`);
    }

    // 2. Idempotency Check: Skip parsing if already parsed and forceReparse is false
    if (document.status === DOCUMENT_STATUS.PARSED && !options.forceReparse) {
      logger.info('Parsing skipped (document already parsed)', {
        module: 'ParseService',
        operation: 'parseDocument',
        requestId,
        documentId,
        userId,
      });
      return document;
    }

    // Handle Portfolio Link documents (URL only, no binary storage file)
    if (document.file_path.startsWith('http')) {
      const portfolioFields = {
        title: document.original_filename || 'Portfolio Link',
        url: document.file_path,
        summary: `Portfolio link registered for user ${userId}`,
        confidence: 1.0,
      };

      const updatedDoc = await this.documentRepo.updateParsedData(documentId, userId, {
        status: DOCUMENT_STATUS.PARSED,
        extracted_text: `Portfolio Link: ${document.file_path}`,
        extracted_fields: {
          ...(document.extracted_fields as Record<string, unknown>),
          ...portfolioFields,
          parsed_at: new Date().toISOString(),
          parser_version: PARSER_VERSION,
        },
      });

      this.dispatchToNextModulePlaceholder(updatedDoc);
      return updatedDoc;
    }

    // Update document status to indicate parsing in progress
    await this.documentRepo.updateStatus(documentId, userId, DOCUMENT_STATUS.PENDING);

    let fileBuffer: Buffer | undefined;
    let mimeType: string | undefined;
    const meta = (document.extracted_fields as Record<string, unknown>) || {};
    mimeType = (meta.mime_type as string) || 'application/pdf';

    // 3. Fetch binary storage file
    try {
      const signedUrl = await this.storageRepo.createSignedUrl(document.file_path, 300);
      const res = await fetch(signedUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching storage object`);
      }
      const arrayBuffer = await res.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
    } catch (fetchErr) {
      logger.error('Failed to fetch storage file for parsing', {
        module: 'ParseService',
        operation: 'parseDocument',
        requestId,
        documentId,
        storagePath: document.file_path,
        fetchErr,
      });

      await this.documentRepo.updateStatus(documentId, userId, DOCUMENT_STATUS.FAILED);
      throw new StorageFetchError(`Failed to fetch file from storage for parsing: ${(fetchErr as Error).message}`);
    }

    // 4. Resolve parser strategy & build versioned prompt
    const parser = this.parserRegistry.resolve(document.file_type);
    const prompt = this.promptBuilder.buildPrompt({
      fileType: document.file_type,
      originalFilename: document.original_filename,
      fileExtension: (meta.extension as string) || '',
    });

    logger.info('Executing AI parsing request', {
      module: 'ParseService',
      operation: 'parseDocument',
      requestId,
      documentId,
      userId,
      fileType: document.file_type,
      parser: parser.supportedType,
      promptVersion: parser.promptVersion,
    });

    let retryCount = 0;

    // 5. Execute Gemini Provider AI request with exponential backoff retries
    let aiResponse;
    try {
      aiResponse = await withRetry(
        async () => {
          retryCount++;
          return await this.geminiProvider.generateStructuredData(
            prompt,
            fileBuffer,
            mimeType
          );
        },
        {
          maxRetries: 2,
          initialDelayMs: 1000,
          shouldRetry: (err: any) => {
            const msg = (err.message || '').toLowerCase();
            return msg.includes('429') || msg.includes('rate limit') || msg.includes('timeout');
          },
        }
      );
    } catch (aiErr) {
      logger.error('AI parsing execution failed after retries', {
        module: 'ParseService',
        operation: 'parseDocument',
        requestId,
        documentId,
        userId,
        retryCount,
        aiErr,
      });

      await this.documentRepo.updateStatus(documentId, userId, DOCUMENT_STATUS.FAILED);
      throw new ParsingError(`AI parsing failed: ${(aiErr as Error).message}`, aiErr);
    }

    // 6. Process response through parser strategy
    let parsedDoc;
    let parsingOutcome: 'PARSED' | 'PARTIAL_SUCCESS' | 'FAILED' = 'PARSED';
    const validationWarnings: string[] = [];

    try {
      parsedDoc = parser.parseResponse(aiResponse, {
        documentType: document.file_type,
        originalFilename: document.original_filename,
        durationMs: Date.now() - startTime,
      });
    } catch (validationErr) {
      logger.warn('Strict schema validation produced warnings during parsing', {
        module: 'ParseService',
        operation: 'parseDocument',
        requestId,
        documentId,
        validationErr,
      });
      parsingOutcome = 'PARTIAL_SUCCESS';
      validationWarnings.push((validationErr as Error).message);

      // Fallback to generic parser format if specific parser schema fails
      const fallbackParser = this.parserRegistry.resolve('other' as any);
      parsedDoc = fallbackParser.parseResponse(aiResponse, {
        documentType: document.file_type,
        originalFilename: document.original_filename,
        durationMs: Date.now() - startTime,
      });
    }

    // 7. Assemble complete metadata payload
    const updatedExtractedFields = {
      ...meta,
      ...parsedDoc.structuredFields,
      ai_model: aiResponse.model,
      provider_name: this.geminiProvider.name,
      parser_version: PARSER_VERSION,
      prompt_version: parser.promptVersion,
      parsed_at: new Date().toISOString(),
      processing_duration_ms: Date.now() - startTime,
      retry_count: Math.max(0, retryCount - 1),
      token_usage: aiResponse.tokenUsage,
      event_date_confidence: parsedDoc.eventDateConfidence,
      parsing_outcome: parsingOutcome,
      validation_warnings: validationWarnings.length > 0 ? validationWarnings : undefined,
    };

    // 8. Update database record with parsed text, fields, event_date, and status
    const updatedDocument = await this.documentRepo.updateParsedData(documentId, userId, {
      extracted_text: parsedDoc.extractedText,
      extracted_fields: updatedExtractedFields,
      event_date: parsedDoc.eventDate,
      status: DOCUMENT_STATUS.PARSED,
    });

    logger.info('Document parsing pipeline completed successfully', {
      module: 'ParseService',
      operation: 'parseDocument',
      requestId,
      documentId,
      userId,
      eventDate: parsedDoc.eventDate,
      confidence: parsedDoc.overallConfidence,
      durationMs: Date.now() - startTime,
    });

    // 9. Reserved Architectural Boundary for Module 4 Categorization
    this.dispatchToNextModulePlaceholder(updatedDocument);

    return updatedDocument;
  }

  /**
   * Triggers Module 4 AI Categorization Pipeline automatically after parsing completes.
   */
  private dispatchToNextModulePlaceholder(document: DocumentRow): void {
    logger.info('Document parsing completed. Dispatching to Module 4 AI Categorization Pipeline', {
      module: 'ParseService',
      operation: 'dispatchToNextModulePlaceholder',
      documentId: document.id,
      userId: document.user_id,
      status: document.status,
    });

    // Execute categorization asynchronously to avoid blocking parsing HTTP response
    setTimeout(async () => {
      try {
        const { getServerContainer } = await import('@/services/container');
        const container = getServerContainer();
        const categorizationService = container.getCategorizationService();
        await categorizationService.categorizeDocument(document.id, document.user_id);
      } catch (err) {
        logger.error('Asynchronous AI categorization execution failed after parsing', {
          module: 'ParseService',
          operation: 'dispatchToNextModulePlaceholder',
          documentId: document.id,
          err,
        });
      }
    }, 100);
  }

}
