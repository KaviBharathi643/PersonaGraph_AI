import { DocumentRepository } from '@/repositories/document.repository';
import { EntityRepository } from '@/repositories/entity.repository';
import { RelationshipRepository, InsertRelationshipInput } from '@/repositories/relationship.repository';
import { GeminiRelationshipProvider } from '@/lib/ai/providers/gemini-relationship-provider';
import { RelationshipRegistry } from './relationships/relationship-registry';
import { PromptBuilderService } from './prompt-builder.service';
import { relationshipResponseSchema, RelationshipResponseInput } from '@/lib/ai/schemas/relationship.schema';
import { RELATIONSHIP_PROMPT_TEMPLATE, RELATIONSHIP_PROMPT_VERSION } from '@/lib/ai/prompts/relationship.prompt';
import { withRetry } from '@/lib/utils/retry';
import { DocumentRow, RelationshipRow } from '@/types/database';
import { GraphData, GraphNode, GraphEdge } from '@/lib/ai/types/relationship';
import { RelationshipInferenceError, ValidationError, DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { DOCUMENT_STATUS } from '@/lib/constants/upload';
import { BATCH_TRIGGER_THRESHOLD, CONFIDENCE_POLICY, RELATIONSHIP_VERSION, RELATIONSHIP_SCHEMA_VERSION } from '@/lib/constants/relationships';

export interface InferRelationshipsOptions {
  forceRefresh?: boolean;
}

export class RelationshipService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly entityRepo: EntityRepository,
    private readonly relationshipRepo: RelationshipRepository,
    private readonly geminiProvider: GeminiRelationshipProvider,
    private readonly relationshipRegistry: RelationshipRegistry,
    private readonly promptBuilder: PromptBuilderService
  ) {}

  /**
   * Batch threshold trigger check. Executes relationship inference only if N >= 3 or forceRefresh is true.
   */
  async checkBatchAndInfer(
    userId: string,
    options: InferRelationshipsOptions = {}
  ): Promise<RelationshipRow[]> {
    const docsResult = await this.documentRepo.listWithFilters({
      userId,
      pageSize: 100,
    });

    const embeddedDocs = docsResult.documents.filter(
      (d) => d.status === DOCUMENT_STATUS.EMBEDDED || d.status === DOCUMENT_STATUS.CATEGORIZED
    );

    if (embeddedDocs.length < 2) {
      logger.info('Relationship inference skipped (fewer than 2 eligible documents)', {
        module: 'RelationshipService',
        operation: 'checkBatchAndInfer',
        userId,
        eligibleDocsCount: embeddedDocs.length,
      });
      return await this.relationshipRepo.getByUserId(userId);
    }

    // Check batch threshold unless forceRefresh is true
    if (!options.forceRefresh && embeddedDocs.length % BATCH_TRIGGER_THRESHOLD !== 0) {
      logger.info('Relationship inference skipped (batch threshold not reached)', {
        module: 'RelationshipService',
        operation: 'checkBatchAndInfer',
        userId,
        embeddedCount: embeddedDocs.length,
        threshold: BATCH_TRIGGER_THRESHOLD,
      });
      return await this.relationshipRepo.getByUserId(userId);
    }

    return await this.inferRelationships(userId, embeddedDocs, options);
  }

  /**
   * Main Relationship Inference & Incremental Graph Merging Workflow.
   */
  async inferRelationships(
    userId: string,
    eligibleDocs: DocumentRow[],
    options: InferRelationshipsOptions = {}
  ): Promise<RelationshipRow[]> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    logger.info('Starting relationship reasoning pipeline', {
      module: 'RelationshipService',
      operation: 'inferRelationships',
      requestId,
      userId,
      docCount: eligibleDocs.length,
    });

    // 1. Gather all document entities & context summaries
    const docSummariesPromises = eligibleDocs.map(async (doc) => {
      const entities = await this.entityRepo.getByDocumentId(doc.id, userId);
      const entityNames = entities.map((e) => e.normalized_name).join(', ');
      return {
        id: doc.id,
        title: doc.original_filename || 'Untitled Document',
        type: doc.file_type,
        category: doc.category || 'Uncategorized',
        eventDate: doc.event_date || 'None',
        entities: entityNames,
        summary: (doc.extracted_text || '').slice(0, 300),
      };
    });

    const docContexts = await Promise.all(docSummariesPromises);
    const validDocIdSet = new Set(eligibleDocs.map((d) => d.id));

    // 2. Build Gemini Pro Reasoning Prompt
    const prompt = `
=== USER CAREER DOCUMENTS (Total: ${docContexts.length}) ===
${docContexts.map((d) => `ID: ${d.id}\nTitle: "${d.title}"\nCategory: ${d.category}\nDate: ${d.eventDate}\nEntities: ${d.entities}\nSummary: ${d.summary}\n---`).join('\n')}
========================

${RELATIONSHIP_PROMPT_TEMPLATE}
`;

    let retryCount = 0;
    let aiResponse;

    // 3. AI Execution with Gemini Pro
    try {
      aiResponse = await withRetry(
        async () => {
          retryCount++;
          return await this.geminiProvider.inferRelationships(prompt);
        },
        {
          maxRetries: 2,
          initialDelayMs: 1500,
          shouldRetry: (err: any) => (err.message || '').includes('429'),
        }
      );
    } catch (aiErr) {
      logger.error('Gemini Pro relationship reasoning failed', {
        module: 'RelationshipService',
        operation: 'inferRelationships',
        requestId,
        userId,
        aiErr,
      });
      throw new RelationshipInferenceError(`Relationship reasoning failed: ${(aiErr as Error).message}`, aiErr);
    }

    // 4. Zod Response Validation
    let parsedResult: RelationshipResponseInput;
    try {
      const rawJson = aiResponse.jsonOutput || {};
      parsedResult = relationshipResponseSchema.parse(rawJson);
    } catch (valErr) {
      logger.warn('Relationship output failed Zod schema validation. Returning empty list.', {
        module: 'RelationshipService',
        operation: 'inferRelationships',
        requestId,
        userId,
        valErr,
      });
      parsedResult = { relationships: [] };
    }

    // 5. Filter & Validate Edges (Confidence >= 0.70, valid UUIDs, no self loops)
    const validEdges: InsertRelationshipInput[] = [];

    for (const rel of parsedResult.relationships) {
      if (!validDocIdSet.has(rel.sourceDocumentId) || !validDocIdSet.has(rel.targetDocumentId)) {
        continue;
      }
      if (rel.confidence < CONFIDENCE_POLICY.IGNORE) {
        continue;
      }
      if (!this.relationshipRegistry.isValidType(rel.relationshipType)) {
        continue;
      }

      validEdges.push({
        user_id: userId,
        source_document_id: rel.sourceDocumentId,
        target_document_id: rel.targetDocumentId,
        relationship_type: rel.relationshipType,
        confidence: rel.confidence,
        explanation: rel.explanation,
        supporting_entities: rel.supportingEntities || [],
        reasoning_model: this.geminiProvider.defaultModel,
        relationship_version: RELATIONSHIP_VERSION,
        relationship_schema_version: RELATIONSHIP_SCHEMA_VERSION,
        created_by_ai: true,
      });
    }

    // 6. Transactional Graph Merge
    try {
      // Step 6a: Delete obsolete edges linked to these documents
      const impactedDocIds = eligibleDocs.map((d) => d.id);
      await this.relationshipRepo.deleteObsoleteByDocumentIds(impactedDocIds, userId);

      // Step 6b: Batch upsert new valid relationship edges
      const upsertedEdges = await this.relationshipRepo.batchUpsert(validEdges);

      logger.info('Relationship graph reasoning completed successfully', {
        module: 'RelationshipService',
        operation: 'inferRelationships',
        requestId,
        userId,
        inferredEdgesCount: upsertedEdges.length,
        durationMs: Date.now() - startTime,
        tokenUsage: aiResponse.tokenUsage,
      });

      // 7. Reserved Boundary Dispatcher for Module 7 Knowledge Graph
      this.dispatchToKnowledgeGraphPlaceholder(userId);

      return upsertedEdges;
    } catch (dbErr) {
      logger.error('Database transaction failed during relationship persistence', {
        module: 'RelationshipService',
        operation: 'inferRelationships',
        requestId,
        userId,
        dbErr,
      });
      throw new DatabaseError(`Relationship persistence failed: ${(dbErr as Error).message}`, dbErr);
    }
  }

  /**
   * Assembles complete GraphData payload (Nodes, Edges, Metrics) for UI rendering.
   */
  async getGraphData(userId: string): Promise<GraphData> {
    const docsResult = await this.documentRepo.listWithFilters({
      userId,
      pageSize: 200,
    });

    const edges = await this.relationshipRepo.getByUserId(userId);

    const nodes: GraphNode[] = docsResult.documents.map((doc) => ({
      id: doc.id,
      title: doc.original_filename || 'Untitled Document',
      fileType: doc.file_type,
      category: doc.category || 'Uncategorized',
      eventDate: doc.event_date,
      status: doc.status,
    }));

    const graphEdges: GraphEdge[] = edges.map((e) => ({
      id: e.id,
      source: e.source_document_id,
      target: e.target_document_id,
      type: e.relationship_type,
      confidence: e.confidence || 0.85,
      explanation: e.explanation || 'No explanation provided.',
      supportingEntities: e.supporting_entities || [],
    }));

    const metrics = await this.relationshipRepo.getGraphMetrics(userId, nodes.length);

    return {
      nodes,
      edges: graphEdges,
      metrics,
    };
  }

  /**
   * Reserved Architectural Extension Point for Module 7 Knowledge Graph Dispatcher.
   */
  private dispatchToKnowledgeGraphPlaceholder(userId: string): void {
    logger.debug('Reserved Module 7 Knowledge Graph boundary triggered', {
      module: 'RelationshipService',
      operation: 'dispatchToKnowledgeGraphPlaceholder',
      userId,
    });
  }
}
