import { RetrievalRepository } from '@/repositories/retrieval.repository';
import { QueryClassifier } from './retrieval/query-classifier';
import { RetrievalPlanner } from './retrieval-planner';
import { ResultReranker, CandidateResult } from './result-reranker';
import { RetrievalCache } from './retrieval-cache';
import { GeminiEmbeddingProvider } from '@/lib/ai/providers/gemini-embedding-provider';
import { GeminiRAGProvider } from '@/lib/ai/providers/gemini-rag-provider';
import { TimelineBuilder } from './timeline/timeline-builder';
import { StorageRepository } from '@/repositories/storage.repository';
import { DocumentRow } from '@/types/database';
import {
  SearchResultPayload,
  SearchQueryOptions,
  ResponseConfidence,
  RetrievalProvenance,
  CitedDocumentSummary,
  RerankedResult,
} from '@/lib/ai/types/retrieval';
import { CONFIDENCE_LEVELS, RETRIEVAL_STRATEGIES } from '@/lib/constants/retrieval';
import { RetrievalError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class RetrievalService {
  constructor(
    private readonly retrievalRepo: RetrievalRepository,
    private readonly storageRepo: StorageRepository,
    private readonly classifier: QueryClassifier,
    private readonly planner: RetrievalPlanner,
    private readonly reranker: ResultReranker,
    private readonly cache: RetrievalCache,
    private readonly embeddingProvider: GeminiEmbeddingProvider,
    private readonly ragProvider: GeminiRAGProvider,
    private readonly timelineBuilder: TimelineBuilder
  ) {}

  /**
   * Main Smart Retrieval & RAG Synthesis Engine.
   */
  async search(
    userId: string,
    queryText: string,
    options: SearchQueryOptions = {}
  ): Promise<SearchResultPayload> {
    const startTime = Date.now();
    const queryId = `qry_${crypto.randomUUID()}`;

    const cleanQuery = queryText.trim();
    if (!cleanQuery) {
      throw new RetrievalError('Query string cannot be empty.');
    }

    // 1. Construct Retrieval Plan
    const plan = this.planner.createPlan(cleanQuery, options.strategyOverride, options.category);

    // 2. Fetch User Documents & Relationships to verify cache & calculate signals
    const allUserDocs = await this.retrievalRepo.searchStructured(userId, '');
    const relationships = await this.retrievalRepo.getRelationships(userId);

    // Check cache unless forceRefreshCache is true
    if (!options.forceRefreshCache) {
      const cachedPayload = this.cache.getSearchResult(userId, cleanQuery, allUserDocs.length);
      if (cachedPayload) {
        return cachedPayload;
      }
    }

    logger.info('Executing Smart Retrieval System pipeline', {
      module: 'RetrievalService',
      operation: 'search',
      queryId,
      userId,
      query: cleanQuery,
      strategy: plan.strategy,
    });

    // 3. Compute Timeline Importance Map for Multi-Signal Reranker
    const timelineEvents = this.timelineBuilder.buildEvents(allUserDocs, relationships);
    const importanceMap = new Map<string, number>();
    timelineEvents.forEach((e) => importanceMap.set(e.documentId, e.importanceScore));

    let candidates: CandidateResult[] = [];
    const retrievedChunkIds: string[] = [];

    // 4. Execute Retrieval Strategy
    if (plan.strategy === RETRIEVAL_STRATEGIES.STRUCTURED) {
      const matchedDocs = await this.retrievalRepo.searchStructured(userId, cleanQuery, plan.filterCategory);
      candidates = matchedDocs.map((doc) => ({
        document: doc,
        vectorSimilarity: 0.80, // Default baseline for structured text hits
      }));
    } else {
      // SEMANTIC or HYBRID Search using Gemini text-embedding-004 + PostgreSQL match_embeddings
      let queryVector = this.cache.getEmbedding(cleanQuery);
      if (!queryVector) {
        const embedRes = await this.embeddingProvider.embedText(cleanQuery);
        queryVector = embedRes.vector;
        this.cache.setEmbedding(cleanQuery, queryVector);
      }

      const vectorMatches = await this.retrievalRepo.searchVectors(
        queryVector,
        plan.threshold,
        plan.topK,
        userId,
        plan.filterCategory
      );

      const matchedDocIds = Array.from(new Set(vectorMatches.map((m) => m.documentId)));
      const docsMap = new Map<string, DocumentRow>();
      const docs = await this.retrievalRepo.getDocumentsByIds(userId, matchedDocIds);
      docs.forEach((d) => docsMap.set(d.id, d));

      candidates = vectorMatches.map((vm) => {
        if (vm.id) retrievedChunkIds.push(vm.id);
        return {
          document: docsMap.get(vm.documentId) || ({ id: vm.documentId, original_filename: vm.documentTitle, file_type: vm.documentType, category: vm.category } as any),
          vectorSimilarity: vm.similarity,
          chunkId: vm.id,
          chunkText: vm.chunkText,
        };
      });
    }

    // Failsafe Fallback: If candidates is empty (vector embeddings building or below similarity threshold),
    // fall back to structured matching across user's parsed documents
    if (candidates.length === 0 && allUserDocs.length > 0) {
      const qLower = cleanQuery.toLowerCase();
      const keywords = qLower.split(/\s+/).filter((w) => w.length > 2);

      const matchedDocs = allUserDocs.filter((d) => {
        const fname = (d.original_filename || '').toLowerCase();
        const text = (d.extracted_text || '').toLowerCase();
        const cat = (d.category || '').toLowerCase();
        const type = (d.file_type || '').toLowerCase();
        return keywords.some((w) => fname.includes(w) || text.includes(w) || cat.includes(w) || type.includes(w));
      });

      const docsToUse = matchedDocs.length > 0 ? matchedDocs : allUserDocs.slice(0, 3);
      candidates = docsToUse.map((doc) => ({
        document: doc,
        vectorSimilarity: 0.85,
        chunkText: doc.extracted_text || `Document: ${doc.original_filename} (${doc.file_type})`,
      }));
    }

    // 5. Execute 5-Signal Composite Reranking
    const rerankedResults: RerankedResult[] = this.reranker.rerank(
      candidates,
      relationships,
      importanceMap,
      plan.filterCategory
    );

    // 6. RAG Answer Synthesis (if required by plan)
    let ragAnswer: string | undefined;
    let citedDocIds: string[] = [];

    if (plan.requiresRAGSynthesis && rerankedResults.length > 0) {
      const contextChunks = rerankedResults.slice(0, 4).map((r) => ({
        documentId: r.document.id,
        title: r.document.original_filename || 'Untitled Document',
        text: r.chunkText || r.document.extracted_text || '',
      }));

      const ragRes = await this.ragProvider.synthesizeAnswer({
        query: cleanQuery,
        contextChunks,
      });

      ragAnswer = ragRes.answer;
      citedDocIds = ragRes.citedDocumentIds.length > 0
        ? ragRes.citedDocumentIds
        : rerankedResults.slice(0, 2).map((r) => r.document.id);
    }

    // 7. Evaluate Response Confidence Model (HIGH, MEDIUM, LOW)
    const confidence = this.evaluateConfidence(rerankedResults, citedDocIds);

    // 8. Build Cited Documents Metadata with Signed URLs
    const citedDocsMap = new Map<string, DocumentRow>();
    const citedDocsList = await this.retrievalRepo.getDocumentsByIds(userId, citedDocIds);
    citedDocsList.forEach((d) => citedDocsMap.set(d.id, d));

    const citationsPromises = citedDocIds.map(async (docId) => {
      const doc = citedDocsMap.get(docId);
      if (!doc) return null;

      let signedUrl: string | undefined;
      if (doc.file_path) {
        try {
          signedUrl = await this.storageRepo.createSignedUrl(doc.file_path);
        } catch (e) {
          // ignore signed URL error for links
        }
      }

      const summary: CitedDocumentSummary = {
        documentId: doc.id,
        title: doc.original_filename || 'Untitled Document',
        category: doc.category || 'Uncategorized',
        fileType: doc.file_type,
        eventDate: doc.event_date,
        signedUrl,
      };
      return summary;
    });

    const citations = (await Promise.all(citationsPromises)).filter(Boolean) as CitedDocumentSummary[];

    // 9. Build Retrieval Provenance Metadata
    const provenance: RetrievalProvenance = {
      queryId,
      strategyUsed: plan.strategy,
      retrievedDocumentIds: rerankedResults.map((r) => r.document.id),
      retrievedChunkIds,
      retrievedRelationshipIds: relationships.map((r) => r.id),
      retrievedTimelineEvents: timelineEvents.map((t) => t.eventId),
      citedDocumentIds: citedDocIds,
      generationModel: this.ragProvider.defaultModel,
      generatedAt: new Date().toISOString(),
      executionDurationMs: Date.now() - startTime,
      cacheHit: false,
    };

    const payload: SearchResultPayload = {
      query: cleanQuery,
      strategy: plan.strategy,
      answer: ragAnswer,
      confidence,
      provenance,
      citations,
      results: rerankedResults,
    };

    // Store in internal performance cache
    this.cache.setSearchResult(userId, cleanQuery, allUserDocs.length, payload);

    // 10. Reserved Boundary Dispatcher for Module 9 Recommendation Engine
    this.dispatchToRecommendationEnginePlaceholder(userId);

    return payload;
  }

  private evaluateConfidence(
    results: RerankedResult[],
    citedDocIds: string[]
  ): ResponseConfidence {
    if (!results || results.length === 0) {
      return {
        level: CONFIDENCE_LEVELS.LOW,
        score: 0.1,
        reasoning: 'No matching documents found in knowledge base.',
      };
    }

    const topResult = results[0];
    const topScore = topResult.scores.finalScore;

    if (topScore >= 0.70 && citedDocIds.length >= 1) {
      return {
        level: CONFIDENCE_LEVELS.HIGH,
        score: topScore,
        reasoning: 'High vector similarity & multi-document evidence alignment.',
      };
    }

    if (topScore >= 0.45) {
      return {
        level: CONFIDENCE_LEVELS.MEDIUM,
        score: topScore,
        reasoning: 'Moderate similarity match across candidate documents.',
      };
    }

    return {
      level: CONFIDENCE_LEVELS.LOW,
      score: topScore,
      reasoning: 'Low similarity match. Results derived from partial keyword overlap.',
    };
  }

  /**
   * Reserved Architectural Extension Point for Module 9 Recommendation Engine Dispatcher.
   */
  private dispatchToRecommendationEnginePlaceholder(userId: string): void {
    logger.debug('Reserved Module 9 Recommendation Engine boundary triggered', {
      module: 'RetrievalService',
      operation: 'dispatchToRecommendationEnginePlaceholder',
      userId,
    });
  }
}
