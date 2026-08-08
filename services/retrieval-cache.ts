import { SearchResultPayload } from '@/lib/ai/types/retrieval';
import { logger } from '@/lib/logger/logger';

export class RetrievalCache {
  private readonly cache = new Map<string, { payload: SearchResultPayload; docCount: number; cachedAt: number }>();
  private readonly embeddingCache = new Map<string, number[]>();

  public getEmbedding(queryText: string): number[] | undefined {
    return this.embeddingCache.get(queryText.trim().toLowerCase());
  }

  public setEmbedding(queryText: string, vector: number[]): void {
    this.embeddingCache.set(queryText.trim().toLowerCase(), vector);
  }

  public getSearchResult(
    userId: string,
    queryText: string,
    docCount: number
  ): SearchResultPayload | undefined {
    const cacheKey = `${userId}:${queryText.trim().toLowerCase()}`;
    const entry = this.cache.get(cacheKey);

    if (entry && entry.docCount === docCount) {
      logger.info('Retrieval search result served from performance cache', {
        module: 'RetrievalCache',
        operation: 'getSearchResult',
        userId,
        queryText,
      });
      return {
        ...entry.payload,
        provenance: {
          ...entry.payload.provenance,
          cacheHit: true,
        },
      };
    }
    return undefined;
  }

  public setSearchResult(
    userId: string,
    queryText: string,
    docCount: number,
    payload: SearchResultPayload
  ): void {
    const cacheKey = `${userId}:${queryText.trim().toLowerCase()}`;
    this.cache.set(cacheKey, {
      payload,
      docCount,
      cachedAt: Date.now(),
    });
  }

  public invalidate(userId: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${userId}:`)) {
        this.cache.delete(key);
      }
    }
  }
}
