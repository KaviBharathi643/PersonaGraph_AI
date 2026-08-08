export interface IEmbeddingProvider {
  name: string;
  defaultModel: string;
  dimension: number;

  embedText(text: string, model?: string): Promise<{ vector: number[]; tokenCount?: number }>;
  embedBatch(texts: string[], model?: string): Promise<{ vectors: number[][]; totalTokens?: number }>;
}
