import { SupabaseClient } from '@supabase/supabase-js';
import { Database, DocumentRow, RelationshipRow } from '@/types/database';
import { VectorMatchResult } from '@/lib/ai/types/embedding';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class RetrievalRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Executes PostgreSQL match_embeddings RPC for vector similarity search.
   */
  async searchVectors(
    queryEmbedding: number[],
    threshold: number,
    topK: number,
    userId: string,
    filterCategory?: string
  ): Promise<VectorMatchResult[]> {
    try {
      const { data, error } = await (this.client.rpc as any)('match_embeddings', {
        query_embedding: queryEmbedding,
        match_threshold: threshold,
        match_count: topK,
        p_user_id: userId,
        filter_category: filterCategory || undefined,
      });

      if (error) {
        logger.error('Failed vector search in RetrievalRepository', {
          module: 'RetrievalRepository',
          operation: 'searchVectors',
          userId,
          errorCode: error.code,
        });
        throw new DatabaseError(`Vector search failed: ${error.message}`, error);
      }

      return (data as VectorMatchResult[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error during vector search', err);
    }
  }

  /**
   * Executes structured text filtering across user documents.
   */
  async searchStructured(
    userId: string,
    queryText: string,
    filterCategory?: string
  ): Promise<DocumentRow[]> {
    try {
      let query = this.client
        .from('documents')
        .select('*')
        .eq('user_id', userId);

      if (filterCategory && filterCategory !== 'All' && filterCategory !== 'ALL') {
        query = query.eq('category', filterCategory as any);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        throw new DatabaseError(`Structured document search failed: ${error.message}`, error);
      }

      const docs = (data as DocumentRow[]) || [];
      const q = queryText.toLowerCase().trim();

      if (!q || q === 'latest resume' || q === 'my certificates' || q === 'all') {
        return docs;
      }

      return docs.filter(
        (d) =>
          (d.original_filename || '').toLowerCase().includes(q) ||
          (d.extracted_text || '').toLowerCase().includes(q) ||
          (d.category || '').toLowerCase().includes(q) ||
          (d.file_type || '').toLowerCase().includes(q)
      );
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error during structured search', err);
    }
  }

  /**
   * Fetches all user documents.
   */
  async getDocumentsByIds(userId: string, documentIds: string[]): Promise<DocumentRow[]> {
    if (!documentIds || documentIds.length === 0) return [];
    try {
      const { data, error } = await this.client
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .in('id', documentIds);

      if (error) {
        throw new DatabaseError(`Failed to fetch documents by IDs: ${error.message}`, error);
      }
      return (data as DocumentRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching documents by IDs', err);
    }
  }

  /**
   * Fetches user relationship edges.
   */
  async getRelationships(userId: string): Promise<RelationshipRow[]> {
    try {
      const { data, error } = await this.client
        .from('relationships')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        throw new DatabaseError(`Failed to fetch relationships: ${error.message}`, error);
      }
      return (data as RelationshipRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching relationships', err);
    }
  }
}
