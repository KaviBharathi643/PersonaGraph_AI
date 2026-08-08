import { DocumentCategory, DocumentRow } from '@/types/database';
import { RetrievalStrategyType, ConfidenceLevelType } from '@/lib/constants/retrieval';

export interface RetrievalPlan {
  query: string;
  strategy: RetrievalStrategyType;
  topK: number;
  threshold: number;
  requiresReranking: boolean;
  requiresRAGSynthesis: boolean;
  filterCategory?: string;
}

export interface ScoreBreakdown {
  vectorSimilarity: number;
  relationshipStrength: number;
  timelineImportance: number;
  categoryMatch: number;
  recencyBonus: number;
  finalScore: number;
}

export interface RerankedResult {
  document: DocumentRow;
  chunkId?: string;
  chunkText?: string;
  scores: ScoreBreakdown;
}

export interface CitedDocumentSummary {
  documentId: string;
  title: string;
  category: DocumentCategory | 'Uncategorized';
  fileType: string;
  eventDate?: string | null;
  signedUrl?: string;
}

export interface ResponseConfidence {
  level: ConfidenceLevelType;
  score: number; // 0.0 to 1.0
  reasoning: string;
}

export interface RetrievalProvenance {
  queryId: string;
  strategyUsed: RetrievalStrategyType;
  retrievedDocumentIds: string[];
  retrievedChunkIds: string[];
  retrievedRelationshipIds: string[];
  retrievedTimelineEvents: string[];
  citedDocumentIds: string[];
  generationModel: string;
  generatedAt: string;
  executionDurationMs: number;
  cacheHit: boolean;
}

export interface SearchResultPayload {
  query: string;
  strategy: RetrievalStrategyType;
  answer?: string; // Synthesized RAG answer
  confidence: ResponseConfidence;
  provenance: RetrievalProvenance;
  citations: CitedDocumentSummary[];
  results: RerankedResult[];
}

export interface SearchQueryOptions {
  strategyOverride?: RetrievalStrategyType;
  category?: string;
  topK?: number;
  forceRefreshCache?: boolean;
}
