import { DocumentRepository } from '@/repositories/document.repository';
import { EntityRepository, InsertEntityInput } from '@/repositories/entity.repository';
import { CategoryHistoryRepository } from '@/repositories/category-history.repository';
import { GeminiProvider } from '@/lib/ai/providers/gemini-provider';
import { CategoryRegistry } from './categorization/category-registry';
import { PromptBuilderService } from './prompt-builder.service';
import { categorizationResponseSchema, CategorizationResponse } from '@/lib/ai/schemas/categorization.schema';
import { CATEGORIZATION_PROMPT_TEMPLATE, CATEGORIZATION_PROMPT_VERSION } from '@/lib/ai/prompts/categorization.prompt';
import { normalizeEntityName } from '@/lib/utils/normalize-entity';
import { withRetry } from '@/lib/utils/retry';
import { DocumentRow, DocumentCategory } from '@/types/database';
import { CategorizationError, ValidationError, DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { DOCUMENT_STATUS } from '@/lib/constants/upload';
import { CONFIDENCE_THRESHOLDS, CATEGORIZER_VERSION, CATEGORY_SCHEMA_VERSION } from '@/lib/constants/categorization';

export interface CategorizeDocumentOptions {
  forceRecategorize?: boolean;
}

export class CategorizationService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly entityRepo: EntityRepository,
    private readonly categoryHistoryRepo: CategoryHistoryRepository,
    private readonly geminiProvider: GeminiProvider,
    private readonly categoryRegistry: CategoryRegistry,
    private readonly promptBuilder: PromptBuilderService
  ) {}

  /**
   * Orchestrates document categorization and secondary entity extraction pipeline.
   */
  async categorizeDocument(
    documentId: string,
    userId: string,
    options: CategorizeDocumentOptions = {}
  ): Promise<DocumentRow> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // 1. Fetch document record
    const document = await this.documentRepo.getById(documentId, userId);
    if (!document) {
      throw new ValidationError(`Document "${documentId}" not found or access denied.`);
    }

    // Idempotency check: Skip if already categorized and forceRecategorize is false
    if (document.status === DOCUMENT_STATUS.CATEGORIZED && !options.forceRecategorize) {
      logger.info('Categorization skipped (document already categorized)', {
        module: 'CategorizationService',
        operation: 'categorizeDocument',
        requestId,
        documentId,
        userId,
      });
      return document;
    }

    // 2. Build Categorization Prompt
    const meta = (document.extracted_fields as Record<string, unknown>) || {};
    const textContext = document.extracted_text || JSON.stringify(meta);

    const prompt = `
=== DOCUMENT METADATA ===
Original Filename: ${document.original_filename || 'Unknown'}
File Type: ${document.file_type}
Extracted Content: ${textContext.slice(0, 3000)}
========================

${CATEGORIZATION_PROMPT_TEMPLATE}
`;

    logger.info('Executing AI categorization request', {
      module: 'CategorizationService',
      operation: 'categorizeDocument',
      requestId,
      documentId,
      userId,
    });

    let retryCount = 0;
    let aiResponse;

    // 3. AI Execution with Exponential Backoff
    try {
      aiResponse = await withRetry(
        async () => {
          retryCount++;
          return await this.geminiProvider.generateStructuredData(prompt);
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
      logger.error('AI categorization execution failed after retries', {
        module: 'CategorizationService',
        operation: 'categorizeDocument',
        requestId,
        documentId,
        userId,
        aiErr,
      });
      throw new CategorizationError(`Categorization AI call failed: ${(aiErr as Error).message}`, aiErr);
    }

    // 4. Zod Response Validation
    let parsedResult: CategorizationResponse;
    try {
      const rawJson = aiResponse.jsonOutput || {};
      parsedResult = categorizationResponseSchema.parse(rawJson);
    } catch (valErr) {
      logger.warn('Categorization output failed Zod schema validation. Falling back to default category.', {
        module: 'CategorizationService',
        operation: 'categorizeDocument',
        requestId,
        documentId,
        valErr,
      });
      parsedResult = {
        category: 'Projects',
        confidence: 0.70,
        reasoning: 'Fallback classification assigned due to AI schema mismatch.',
        secondaryEntities: [],
      };
    }

    // PHASE 1: Classification Phase
    const primaryCategory = parsedResult.category as DocumentCategory;
    const confidence = parsedResult.confidence;
    const reasoning = parsedResult.reasoning;
    const needsManualReview = confidence < CONFIDENCE_THRESHOLDS.AUTO_ACCEPT;

    // PHASE 2: Entity Extraction & Deduplication Phase
    const rawEntities = parsedResult.secondaryEntities || [];
    const entityMap = new Map<string, InsertEntityInput>();

    for (const raw of rawEntities) {
      const normalizedName = normalizeEntityName(raw.entityName);
      if (!normalizedName) continue;

      const dedupeKey = `${raw.entityType.toLowerCase()}:${normalizedName.toLowerCase()}`;
      if (!entityMap.has(dedupeKey)) {
        entityMap.set(dedupeKey, {
          document_id: documentId,
          user_id: userId,
          entity_type: raw.entityType,
          entity_name: raw.entityName,
          normalized_name: normalizedName,
          confidence: raw.confidence,
          source_span: raw.sourceSpan || null,
          extraction_method: 'AI',
          created_by_ai: true,
        });
      }
    }

    const uniqueEntities = Array.from(entityMap.values());

    // 5. Transactional Boundary Execution
    try {
      // Step 5a: Batch insert deduplicated entities first
      if (uniqueEntities.length > 0) {
        await this.entityRepo.deleteByDocumentId(documentId, userId);
        await this.entityRepo.batchInsert(uniqueEntities);
      }

      // Step 5b: Assemble document metadata update payload
      const updatedFields = {
        ...meta,
        categorization_reasoning: reasoning,
        categorizer_version: CATEGORIZER_VERSION,
        category_schema_version: CATEGORY_SCHEMA_VERSION,
        prompt_version: CATEGORIZATION_PROMPT_VERSION,
        category_source: 'AI',
        categorized_at: new Date().toISOString(),
        needs_manual_review: needsManualReview,
        ai_model: aiResponse.model,
        processing_duration_ms: Date.now() - startTime,
        retry_count: Math.max(0, retryCount - 1),
        token_usage: aiResponse.tokenUsage,
        entity_count: uniqueEntities.length,
      };

      const updatedDoc = await this.documentRepo.updateCategorizedData(documentId, userId, {
        category: primaryCategory,
        category_confidence: confidence,
        status: DOCUMENT_STATUS.CATEGORIZED,
        extracted_fields: updatedFields,
      });

      logger.info('Document categorization completed successfully', {
        module: 'CategorizationService',
        operation: 'categorizeDocument',
        requestId,
        documentId,
        userId,
        primary_category: primaryCategory,
        confidence,
        entity_count: uniqueEntities.length,
        manual_review_required: needsManualReview,
        category_source: 'AI',
        durationMs: Date.now() - startTime,
      });

      // 6. Reserved Boundary Dispatcher for Module 5 Relationship Engine
      this.dispatchToRelationshipEnginePlaceholder(updatedDoc);

      return updatedDoc;
    } catch (dbErr) {
      logger.error('Database persistence failed during categorization. Executing rollback cleanup.', {
        module: 'CategorizationService',
        operation: 'categorizeDocument',
        requestId,
        documentId,
        dbErr,
      });

      // Rollback entity insertion on database error
      try {
        await this.entityRepo.deleteByDocumentId(documentId, userId);
      } catch (rollbackErr) {
        logger.error('Failed to cleanup entity records during rollback', {
          module: 'CategorizationService',
          operation: 'categorizeDocument',
          documentId,
          rollbackErr,
        });
      }

      throw new DatabaseError(`Categorization persistence transaction failed: ${(dbErr as Error).message}`, dbErr);
    }
  }

  /**
   * Manual Category Override with audit logging in category_history table.
   */
  async overrideCategory(
    documentId: string,
    userId: string,
    newCategory: DocumentCategory,
    reason?: string
  ): Promise<DocumentRow> {
    const document = await this.documentRepo.getById(documentId, userId);
    if (!document) {
      throw new ValidationError(`Document "${documentId}" not found or access denied.`);
    }

    if (!this.categoryRegistry.isValidCategory(newCategory)) {
      throw new ValidationError(`Invalid category "${newCategory}".`);
    }

    const oldCategory = document.category;

    // 1. Record Audit Log in category_history
    await this.categoryHistoryRepo.insert({
      document_id: documentId,
      user_id: userId,
      old_category: oldCategory,
      new_category: newCategory,
      changed_by: 'USER',
      reason: reason || 'Manual category override in UI',
    });

    // 2. Update Document Metadata
    const meta = (document.extracted_fields as Record<string, unknown>) || {};
    const updatedFields = {
      ...meta,
      category_source: 'MANUAL',
      ai_category: oldCategory || meta.ai_category || newCategory,
      manual_category: newCategory,
      overridden_by: userId,
      overridden_at: new Date().toISOString(),
      override_reason: reason || null,
      needs_manual_review: false,
    };

    const updatedDoc = await this.documentRepo.updateCategorizedData(documentId, userId, {
      category: newCategory,
      category_confidence: 1.0,
      extracted_fields: updatedFields,
    });

    logger.info('Category manually overridden', {
      module: 'CategorizationService',
      operation: 'overrideCategory',
      documentId,
      userId,
      oldCategory,
      newCategory,
      category_source: 'MANUAL',
    });

    return updatedDoc;
  }

  /**
   * Triggers Module 5 Embedding Pipeline automatically after categorization completes.
   */
  private dispatchToRelationshipEnginePlaceholder(document: DocumentRow): void {
    logger.info('Document categorization completed. Dispatching to Module 5 Embedding Pipeline', {
      module: 'CategorizationService',
      operation: 'dispatchToRelationshipEnginePlaceholder',
      documentId: document.id,
      userId: document.user_id,
      status: document.status,
    });

    // Execute embedding generation asynchronously to avoid blocking categorization HTTP response
    setTimeout(async () => {
      try {
        const { getServerContainer } = await import('@/services/container');
        const container = getServerContainer();
        const embeddingService = container.getEmbeddingService();
        await embeddingService.generateEmbeddings(document.id, document.user_id);
      } catch (err) {
        logger.error('Asynchronous embedding generation failed after categorization', {
          module: 'CategorizationService',
          operation: 'dispatchToRelationshipEnginePlaceholder',
          documentId: document.id,
          err,
        });
      }
    }, 100);
  }

}
