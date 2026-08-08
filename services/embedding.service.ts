import { DocumentRepository } from '@/repositories/document.repository';
import { EntityRepository } from '@/repositories/entity.repository';
import { EmbeddingRepository, InsertEmbeddingInput } from '@/repositories/embedding.repository';
import { ChunkingService } from '@/services/chunking/chunking.service';
import { EmbeddingRegistry } from '@/services/embeddings/embedding-registry';
import { validateVectorSanity } from '@/lib/ai/schemas/embedding.schema';
import { withRetry } from '@/lib/utils/retry';
import { DocumentRow, EmbeddingRow } from '@/types/database';
import { EmbeddingError, ValidationError, DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { DOCUMENT_STATUS } from '@/lib/constants/upload';
import { EMBEDDING_MODELS, EMBEDDING_DIMENSION, EMBEDDING_VERSION, CHUNK_SCHEMA_VERSION, BATCH_CONFIG } from '@/lib/constants/embeddings';

export interface GenerateEmbeddingsOptions {
  forceReembed?: boolean;
}

export class EmbeddingService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly entityRepo: EntityRepository,
    private readonly embeddingRepo: EmbeddingRepository,
    private readonly chunkingService: ChunkingService,
    private readonly embeddingRegistry: EmbeddingRegistry
  ) {}

  /**
   * Orchestrates 5-phase embedding pipeline with incremental re-embedding and vector validation.
   */
  async generateEmbeddings(
    documentId: string,
    userId: string,
    options: GenerateEmbeddingsOptions = {}
  ): Promise<EmbeddingRow[]> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();
    const batchId = crypto.randomUUID();

    // 1. Fetch document record
    const document = await this.documentRepo.getById(documentId, userId);
    if (!document) {
      throw new ValidationError(`Document "${documentId}" not found or access denied.`);
    }

    // Idempotency check: Skip if already embedded and forceReembed is false
    if (document.status === DOCUMENT_STATUS.EMBEDDED && !options.forceReembed) {
      logger.info('Embedding generation skipped (document already embedded)', {
        module: 'EmbeddingService',
        operation: 'generateEmbeddings',
        requestId,
        documentId,
        userId,
      });
      return await this.embeddingRepo.getByDocumentId(documentId, userId);
    }

    // Fetch secondary extracted entities for context header injection
    const entities = await this.entityRepo.getByDocumentId(documentId, userId);
    const normalizedEntities = entities.map((e) => e.normalized_name);
    const entityIds = entities.map((e) => e.id);

    // PHASE 1: Chunk Generation Phase
    const chunks = this.chunkingService.generateChunks(document, entities);
    if (chunks.length === 0) {
      throw new EmbeddingError(`Failed to generate chunks for document "${documentId}".`);
    }

    // PHASE 2: Chunk Validation & Incremental Re-Embedding Hash Check Phase
    const existingEmbeddings = await this.embeddingRepo.getByDocumentId(documentId, userId);
    const existingHashMap = new Map<string, EmbeddingRow>();
    existingEmbeddings.forEach((e) => {
      if (e.chunk_hash) existingHashMap.set(e.chunk_hash, e);
    });

    const provider = this.embeddingRegistry.resolve(EMBEDDING_MODELS.GEMINI_TEXT_EMBEDDING_004);

    // Determine which chunks need API call vs cached
    const chunksToEmbed = chunks.filter(
      (c) => options.forceReembed || !existingHashMap.has(c.chunkHash)
    );

    logger.info('Starting embedding generation phase', {
      module: 'EmbeddingService',
      operation: 'generateEmbeddings',
      requestId,
      batchId,
      documentId,
      userId,
      totalChunks: chunks.length,
      chunksToEmbed: chunksToEmbed.length,
      cachedChunks: chunks.length - chunksToEmbed.length,
    });

    // PHASE 3: Embedding Generation Phase (Batched API Calls)
    const newVectorsMap = new Map<string, number[]>();
    let totalPromptTokens = 0;

    if (chunksToEmbed.length > 0) {
      const chunkTexts = chunksToEmbed.map((c) => c.chunkText);

      // Process in configurable batches
      for (let i = 0; i < chunkTexts.length; i += BATCH_CONFIG.EMBEDDING_BATCH_SIZE) {
        const batchTexts = chunkTexts.slice(i, i + BATCH_CONFIG.EMBEDDING_BATCH_SIZE);
        const batchChunks = chunksToEmbed.slice(i, i + BATCH_CONFIG.EMBEDDING_BATCH_SIZE);

        try {
          const res = await withRetry(
            async () => await provider.embedBatch(batchTexts),
            {
              maxRetries: 2,
              initialDelayMs: 1000,
              shouldRetry: (err: any) => (err.message || '').includes('429'),
            }
          );

          totalPromptTokens += res.totalTokens || 0;

          res.vectors.forEach((vec, idx) => {
            const chunkHash = batchChunks[idx].chunkHash;
            newVectorsMap.set(chunkHash, vec);
          });
        } catch (apiErr) {
          logger.error('Embedding API batch generation failed', {
            module: 'EmbeddingService',
            operation: 'generateEmbeddings',
            requestId,
            batchId,
            documentId,
            batchIndex: i,
            apiErr,
          });
          await this.documentRepo.updateStatus(documentId, userId, DOCUMENT_STATUS.FAILED);
          throw new EmbeddingError(`Embedding API call failed: ${(apiErr as Error).message}`, apiErr);
        }
      }
    }

    // PHASE 4: Vector Validation Phase
    const embeddingInsertInputs: InsertEmbeddingInput[] = [];

    for (const chunk of chunks) {
      let vector = newVectorsMap.get(chunk.chunkHash);
      if (!vector && existingHashMap.has(chunk.chunkHash)) {
        vector = existingHashMap.get(chunk.chunkHash)?.embedding;
      }

      if (!vector) {
        throw new EmbeddingError(`Missing vector representation for chunk ${chunk.chunkIndex}.`);
      }

      // Extended Vector Validation (sanity check, dimension check, zero magnitude, NaN/Infinity check)
      validateVectorSanity(vector);

      embeddingInsertInputs.push({
        document_id: documentId,
        user_id: userId,
        chunk_index: chunk.chunkIndex,
        chunk_hash: chunk.chunkHash,
        chunk_text: chunk.chunkText,
        chunk_summary: chunk.chunkSummary,
        source_section: chunk.sourceSection,
        start_offset: chunk.startOffset,
        end_offset: chunk.endOffset,
        category: document.category,
        entity_ids: entityIds,
        normalized_entities: normalizedEntities,
        document_title: document.original_filename || 'Untitled Document',
        document_type: document.file_type,
        provider_name: provider.name,
        generated_by_ai: true,
        batch_id: batchId,
        embedding: vector,
        embedding_model: provider.defaultModel,
        embedding_dimension: provider.dimension,
        embedding_version: EMBEDDING_VERSION,
        chunk_schema_version: CHUNK_SCHEMA_VERSION,
        token_count: chunk.tokenCount,
      });
    }

    // PHASE 5: Transactional Persistence Phase
    try {
      // Step 5a: Delete old embeddings for document
      await this.embeddingRepo.deleteByDocumentId(documentId, userId);

      // Step 5b: Batch insert new embeddings in database batches
      const createdEmbeddings: EmbeddingRow[] = [];
      for (let i = 0; i < embeddingInsertInputs.length; i += BATCH_CONFIG.DATABASE_BATCH_SIZE) {
        const dbBatch = embeddingInsertInputs.slice(i, i + BATCH_CONFIG.DATABASE_BATCH_SIZE);
        const inserted = await this.embeddingRepo.batchInsert(dbBatch);
        createdEmbeddings.push(...inserted);
      }

      // Step 5c: Update Document Status to 'embedded'
      const updatedFields = {
        ...((document.extracted_fields as Record<string, unknown>) || {}),
        embedding_model: provider.defaultModel,
        embedding_dimension: provider.dimension,
        chunk_count: chunks.length,
        embedded_at: new Date().toISOString(),
        embedding_duration_ms: Date.now() - startTime,
        embedding_batch_id: batchId,
      };

      const updatedDoc = await this.documentRepo.updateCategorizedData(documentId, userId, {
        status: DOCUMENT_STATUS.EMBEDDED,
        extracted_fields: updatedFields,
      });

      logger.info('Document embedding pipeline completed successfully', {
        module: 'EmbeddingService',
        operation: 'generateEmbeddings',
        requestId,
        batchId,
        documentId,
        userId,
        chunkCount: chunks.length,
        embeddedCount: chunksToEmbed.length,
        durationMs: Date.now() - startTime,
      });

      // 6. Reserved Boundary Dispatcher for Module 6 Relationship Engine
      this.dispatchToRelationshipEnginePlaceholder(updatedDoc);

      return createdEmbeddings;
    } catch (dbErr) {
      logger.error('Database transaction failed during embedding persistence. Executing rollback.', {
        module: 'EmbeddingService',
        operation: 'generateEmbeddings',
        requestId,
        batchId,
        documentId,
        dbErr,
      });

      try {
        await this.embeddingRepo.deleteByDocumentId(documentId, userId);
      } catch (rollbackErr) {
        logger.error('Failed to cleanup embeddings during rollback', {
          module: 'EmbeddingService',
          operation: 'generateEmbeddings',
          documentId,
          rollbackErr,
        });
      }

      await this.documentRepo.updateStatus(documentId, userId, DOCUMENT_STATUS.FAILED);
      throw new DatabaseError(`Embedding persistence transaction failed: ${(dbErr as Error).message}`, dbErr);
    }
  }

  /**
   * Triggers Module 6 Relationship Engine automatically after embedding completes.
   */
  private dispatchToRelationshipEnginePlaceholder(document: DocumentRow): void {
    logger.info('Document embedding completed. Dispatching to Module 6 Relationship Engine', {
      module: 'EmbeddingService',
      operation: 'dispatchToRelationshipEnginePlaceholder',
      documentId: document.id,
      userId: document.user_id,
      status: document.status,
    });

    // Execute relationship batch threshold check asynchronously
    setTimeout(async () => {
      try {
        const { getServerContainer } = await import('@/services/container');
        const container = getServerContainer();
        const relationshipService = container.getRelationshipService();
        await relationshipService.checkBatchAndInfer(document.user_id);
      } catch (err) {
        logger.error('Asynchronous relationship reasoning failed after embedding', {
          module: 'EmbeddingService',
          operation: 'dispatchToRelationshipEnginePlaceholder',
          documentId: document.id,
          err,
        });
      }
    }, 100);
  }

}
