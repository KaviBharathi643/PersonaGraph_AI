export interface DocumentChunk {
  chunkIndex: number;
  chunkHash: string;
  chunkText: string;
  chunkSummary: string;
  sourceSection: string;
  startOffset: number;
  endOffset: number;
  tokenCount: number;
}

export interface EmbeddingPayload {
  chunk: DocumentChunk;
  vector: number[];
  model: string;
  dimension: number;
}

export interface VectorMatchResult {
  id: string;
  documentId: string;
  userId: string;
  chunkIndex: number;
  chunkText: string;
  chunkSummary: string | null;
  sourceSection: string | null;
  category: string | null;
  entityIds: string[] | null;
  normalizedEntities: string[] | null;
  documentTitle: string | null;
  documentType: string | null;
  similarity: number;
}

export interface EmbeddingExecutionMetadata {
  jobId: string;
  documentId: string;
  userId: string;
  chunkCount: number;
  embeddedCount: number;
  failedCount: number;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  tokenUsage?: {
    promptTokens?: number;
    totalTokens?: number;
  };
}
