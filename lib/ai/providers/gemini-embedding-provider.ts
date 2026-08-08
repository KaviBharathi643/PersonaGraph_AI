import { IEmbeddingProvider } from './embedding-provider';
import { env } from '@/lib/config/env';
import { EMBEDDING_MODELS, EMBEDDING_DIMENSION } from '@/lib/constants/embeddings';
import { EmbeddingError, RateLimitError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class GeminiEmbeddingProvider implements IEmbeddingProvider {
  public readonly name = 'Google Gemini';
  public readonly defaultModel = EMBEDDING_MODELS.GEMINI_TEXT_EMBEDDING_004;
  public readonly dimension = EMBEDDING_DIMENSION;

  private getApiKey(): string {
    return env.GEMINI_API_KEY;
  }

  async embedText(
    text: string,
    model: string = this.defaultModel
  ): Promise<{ vector: number[]; tokenCount?: number }> {
    const res = await this.embedBatch([text], model);
    return {
      vector: res.vectors[0] || [],
      tokenCount: res.totalTokens,
    };
  }

  async embedBatch(
    texts: string[],
    model: string = this.defaultModel
  ): Promise<{ vectors: number[][]; totalTokens?: number }> {
    if (!texts || texts.length === 0) {
      return { vectors: [] };
    }

    const apiKey = this.getApiKey();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents?key=${apiKey}`;

    const requests = texts.map((t) => ({
      model: `models/${model}`,
      content: {
        parts: [{ text: t }],
      },
      outputDimensionality: 768,
    }));

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (response.status === 429) {
          throw new RateLimitError('Gemini embedding rate limit exceeded.', errorText);
        }
        throw new EmbeddingError(`Gemini embedding API failed (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const rawEmbeddings = data.embeddings || [];
      const vectors: number[][] = rawEmbeddings.map((emb: any) => emb.values || []);

      return {
        vectors,
        totalTokens: texts.reduce((acc, text) => acc + Math.ceil(text.length / 4), 0),
      };
    } catch (err: any) {
      if (err instanceof RateLimitError || err instanceof EmbeddingError) throw err;
      logger.error('Unexpected error generating Gemini embeddings', {
        module: 'GeminiEmbeddingProvider',
        operation: 'embedBatch',
        error: err,
      });
      throw new EmbeddingError(`Failed to generate embeddings: ${err.message}`, err);
    }
  }
}
