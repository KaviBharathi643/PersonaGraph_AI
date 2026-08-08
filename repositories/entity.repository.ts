import { SupabaseClient } from '@supabase/supabase-js';
import { Database, DocumentEntityRow } from '@/types/database';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface InsertEntityInput {
  document_id: string;
  user_id: string;
  entity_type: string;
  entity_name: string;
  normalized_name: string;
  confidence?: number;
  source_span?: string | null;
  extraction_method?: string;
  created_by_ai?: boolean;
}

export class EntityRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Batch inserts deduplicated document entities into document_entities table.
   */
  async batchInsert(entities: InsertEntityInput[]): Promise<DocumentEntityRow[]> {
    if (!entities || entities.length === 0) return [];

    try {
      const { data, error } = await (this.client.from('document_entities') as ReturnType<SupabaseClient<Database>['from']>)
        .upsert(entities, {
          onConflict: 'document_id,entity_type,normalized_name',
          ignoreDuplicates: true,
        })
        .select();

      if (error) {
        logger.error('Failed to batch insert document entities', {
          module: 'EntityRepository',
          operation: 'batchInsert',
          count: entities.length,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to insert document entities: ${error.message}`, error);
      }

      return (data as DocumentEntityRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error batch inserting document entities', err);
    }
  }

  /**
   * Retrieves extracted secondary entities for a given document.
   */
  async getByDocumentId(documentId: string, userId: string): Promise<DocumentEntityRow[]> {
    try {
      const { data, error } = await this.client
        .from('document_entities')
        .select('*')
        .eq('document_id', documentId)
        .eq('user_id', userId);

      if (error) {
        logger.error('Failed to fetch document entities', {
          module: 'EntityRepository',
          operation: 'getByDocumentId',
          documentId,
          userId,
        });
        throw new DatabaseError(`Failed to fetch entities: ${error.message}`, error);
      }

      return (data as DocumentEntityRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching document entities', err);
    }
  }

  /**
   * Deletes all entities associated with a document (used during rollback / re-categorization).
   */
  async deleteByDocumentId(documentId: string, userId: string): Promise<void> {
    try {
      const { error } = await this.client
        .from('document_entities')
        .delete()
        .eq('document_id', documentId)
        .eq('user_id', userId);

      if (error) {
        logger.error('Failed to delete document entities', {
          module: 'EntityRepository',
          operation: 'deleteByDocumentId',
          documentId,
          userId,
        });
        throw new DatabaseError(`Failed to delete document entities: ${error.message}`, error);
      }
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error deleting document entities', err);
    }
  }
}
