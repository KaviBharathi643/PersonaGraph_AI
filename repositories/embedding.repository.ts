import { SupabaseClient } from '@supabase/supabase-js';
import { Database, EmbeddingRow } from '@/types/database';
import { VectorMatchResult } from '@/lib/ai/types/embedding';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface InsertEmbeddingInput {
  document_id: string;
  user_id: string;
  chunk_index: number;
  chunk_hash: string;
  chunk_text: string;
  chunk_summary?: string | null;
  source_section?: string | null;
  start_offset?: number | null;
  end_offset?: number | null;
  category?: string | null;
  entity_ids?: string[] | null;
  normalized_entities?: string[] | null;
  document_title?: string | null;
  document_type?: string | null;
  provider_name?: string | null;
  generated_by_ai?: boolean;
  batch_id?: string | null;
  embedding: number[];
  embedding_model?: string;
  embedding_dimension?: number;
  embedding_version?: string;
  chunk_schema_version?: string;
  token_count?: number;
}

export class EmbeddingRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Batch inserts embedding rows into public.embeddings table.
   */
  async batchInsert(embeddings: InsertEmbeddingInput[]): Promise<EmbeddingRow[]> {
    if (!embeddings || embeddings.length === 0) return [];

    try {
      const { data, error } = await (this.client.from('embeddings') as ReturnType<SupabaseClient<Database>['from']>)
        .insert(embeddings)
        .select();

      if (error) {
        logger.error('Failed to batch insert embeddings', {
          module: 'EmbeddingRepository',
          operation: 'batchInsert',
          count: embeddings.length,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to insert embeddings: ${error.message}`, error);
      }

      return (data as EmbeddingRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error batch inserting embeddings', err);
    }
  }

  /**
   * Deletes all embeddings associated with a document (used during re-embedding transaction).
   */
  async deleteByDocumentId(documentId: string, userId: string): Promise<void> {
    try {
      const { error } = await this.client
        .from('embeddings')
        .delete()
        .eq('document_id', documentId)
        .eq('user_id', userId);

      if (error) {
        logger.error('Failed to delete document embeddings', {
          module: 'EmbeddingRepository',
          operation: 'deleteByDocumentId',
          documentId,
          userId,
        });
        throw new DatabaseError(`Failed to delete embeddings: ${error.message}`, error);
      }
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error deleting embeddings', err);
    }
  }

  /**
   * Retrieves embeddings stored for a given document.
   */
  async getByDocumentId(documentId: string, userId: string): Promise<EmbeddingRow[]> {
    try {
      const { data, error } = await this.client
        .from('embeddings')
        .select('*')
        .eq('document_id', documentId)
        .eq('user_id', userId)
        .order('chunk_index', { ascending: true });

      if (error) {
        logger.error('Failed to fetch document embeddings', {
          module: 'EmbeddingRepository',
          operation: 'getByDocumentId',
          documentId,
          userId,
        });
        throw new DatabaseError(`Failed to fetch embeddings: ${error.message}`, error);
      }

      return (data as EmbeddingRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching embeddings', err);
    }
  }

  /**
   * Cosine similarity search executing PostgreSQL RPC function match_embeddings().
   * Strictly scoped to authenticated user.
   */
  async matchEmbeddings(
    queryEmbedding: number[],
    threshold: number = 0.6,
    matchCount: number = 10,
    userId: string,
    filterCategory?: string
  ): Promise<VectorMatchResult[]> {
    try {
      const { data, error } = await (this.client.rpc as any)('match_embeddings', {
        query_embedding: queryEmbedding,
        match_threshold: threshold,
        match_count: matchCount,
        p_user_id: userId,
        filter_category: filterCategory || undefined,
      });

      if (error) {
        logger.error('Failed to execute match_embeddings RPC similarity search', {
          module: 'EmbeddingRepository',
          operation: 'matchEmbeddings',
          userId,
          filterCategory,
          errorCode: error.code,
        });
        throw new DatabaseError(`Vector similarity search failed: ${error.message}`, error);
      }

      return (data as VectorMatchResult[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error executing vector similarity search', err);
    }
  }
}
