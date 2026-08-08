import { SupabaseClient } from '@supabase/supabase-js';
import { Database, CategoryHistoryRow } from '@/types/database';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface InsertCategoryHistoryInput {
  document_id: string;
  user_id: string;
  old_category: string | null;
  new_category: string;
  changed_by?: string;
  reason?: string | null;
}

export class CategoryHistoryRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Appends a new audit record to category_history table.
   */
  async insert(input: InsertCategoryHistoryInput): Promise<CategoryHistoryRow> {
    try {
      const { data, error } = await (this.client.from('category_history') as ReturnType<SupabaseClient<Database>['from']>)
        .insert(input)
        .select()
        .single();

      if (error) {
        logger.error('Failed to insert category history audit record', {
          module: 'CategoryHistoryRepository',
          operation: 'insert',
          documentId: input.document_id,
          userId: input.user_id,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to insert category history: ${error.message}`, error);
      }

      return data as CategoryHistoryRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error creating category history record', err);
    }
  }

  /**
   * Fetches audit history for a document.
   */
  async getByDocumentId(documentId: string, userId: string): Promise<CategoryHistoryRow[]> {
    try {
      const { data, error } = await this.client
        .from('category_history')
        .select('*')
        .eq('document_id', documentId)
        .eq('user_id', userId)
        .order('changed_at', { ascending: false });

      if (error) {
        logger.error('Failed to fetch category history', {
          module: 'CategoryHistoryRepository',
          operation: 'getByDocumentId',
          documentId,
          userId,
        });
        throw new DatabaseError(`Failed to fetch category history: ${error.message}`, error);
      }

      return (data as CategoryHistoryRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching category history', err);
    }
  }
}
