import { SupabaseClient } from '@supabase/supabase-js';
import { Database, DocumentRow, DocumentFileType, DocumentStatus, DocumentCategory } from '@/types/database';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface DocumentInsertInput {
  user_id: string;
  file_path: string;
  file_type: DocumentFileType;
  original_filename: string | null;
  status: DocumentStatus;
  extracted_text?: string | null;
  extracted_fields?: Record<string, unknown> | null;
  category?: string | null;
  category_confidence?: number | null;
  event_date?: string | null;
}

export interface ListDocumentsParams {
  userId: string;
  fileType?: string;
  status?: string;
  category?: string;
  sortBy?: 'newest' | 'oldest' | 'filename';
  page?: number;
  pageSize?: number;
}

export interface ListDocumentsResult {
  documents: DocumentRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export class DocumentRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Inserts a new document record.
   */
  async insert(input: DocumentInsertInput): Promise<DocumentRow> {
    try {
      const { data, error } = await (this.client.from('documents') as ReturnType<SupabaseClient<Database>['from']>)
        .insert(input)
        .select()
        .single();

      if (error) {
        logger.error('Failed to insert document record', {
          module: 'DocumentRepository',
          operation: 'insert',
          userId: input.user_id,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to create document record: ${error.message}`, error);
      }

      return data as DocumentRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error creating document record', err);
    }
  }

  /**
   * Retrieves a document by ID and owner.
   */
  async getById(id: string, userId: string): Promise<DocumentRow | null> {
    try {
      const { data, error } = await this.client
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        logger.error('Failed to fetch document by ID', {
          module: 'DocumentRepository',
          operation: 'getById',
          documentId: id,
          userId,
        });
        throw new DatabaseError(`Failed to fetch document: ${error.message}`, error);
      }

      return data as DocumentRow | null;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching document', err);
    }
  }

  /**
   * Searches for duplicate document by SHA-256 hash scoped to authenticated user.
   */
  async findByHash(userId: string, sha256Hash: string): Promise<DocumentRow | null> {
    try {
      const { data, error } = await this.client
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .contains('extracted_fields', { sha256: sha256Hash })
        .maybeSingle();

      if (error) {
        return null;
      }

      return data as DocumentRow | null;
    } catch {
      return null;
    }
  }

  /**
   * Lists documents with pagination, filtering, and sorting.
   */
  async listWithFilters(params: ListDocumentsParams): Promise<ListDocumentsResult> {
    const {
      userId,
      fileType = 'all',
      status = 'all',
      category = 'all',
      sortBy = 'newest',
      page = 1,
      pageSize = 9,
    } = params;

    try {
      let query = this.client
        .from('documents')
        .select('*', { count: 'exact' })
        .eq('user_id', userId);

      if (fileType !== 'all') {
        query = query.eq('file_type', fileType as DocumentFileType);
      }

      if (status !== 'all') {
        query = query.eq('status', status as DocumentStatus);
      }

      if (category === 'needs_review') {
        query = query.contains('extracted_fields', { needs_manual_review: true });
      } else if (category !== 'all') {
        query = query.eq('category', category as DocumentCategory);
      }


      if (sortBy === 'newest') {
        query = query.order('created_at', { ascending: false });
      } else if (sortBy === 'oldest') {
        query = query.order('created_at', { ascending: true });
      } else if (sortBy === 'filename') {
        query = query.order('original_filename', { ascending: true });
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data, count, error } = await query.range(from, to);

      if (error) {
        logger.error('Failed to list documents', {
          module: 'DocumentRepository',
          operation: 'listWithFilters',
          userId,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to list documents: ${error.message}`, error);
      }

      const totalCount = count || 0;
      const totalPages = Math.ceil(totalCount / pageSize) || 1;

      return {
        documents: (data as DocumentRow[]) || [],
        totalCount,
        page,
        pageSize,
        totalPages,
      };
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error listing documents', err);
    }
  }

  /**
   * Updates document record with parsed AI fields and text.
   */
  async updateParsedData(
    id: string,
    userId: string,
    dataToUpdate: {
      extracted_text?: string | null;
      extracted_fields?: Record<string, unknown> | null;
      event_date?: string | null;
      status: DocumentStatus;
    }
  ): Promise<DocumentRow> {
    try {
      const { data, error } = await (this.client.from('documents') as ReturnType<SupabaseClient<Database>['from']>)
        .update(dataToUpdate)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        logger.error('Failed to update document parsed data', {
          module: 'DocumentRepository',
          operation: 'updateParsedData',
          documentId: id,
          userId,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to update document record: ${error.message}`, error);
      }

      return data as DocumentRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error updating document record', err);
    }
  }

  /**
   * Updates document record with categorization and entity fields.
   */
  async updateCategorizedData(
    id: string,
    userId: string,
    dataToUpdate: {
      category?: DocumentCategory | null;
      category_confidence?: number | null;
      status?: DocumentStatus;
      extracted_fields?: Record<string, unknown> | null;
    }
  ): Promise<DocumentRow> {
    try {
      const { data, error } = await (this.client.from('documents') as ReturnType<SupabaseClient<Database>['from']>)
        .update(dataToUpdate)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        logger.error('Failed to update document categorized data', {
          module: 'DocumentRepository',
          operation: 'updateCategorizedData',
          documentId: id,
          userId,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to update document record: ${error.message}`, error);
      }

      return data as DocumentRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error updating document record', err);
    }
  }

  /**
   * Updates document status.
   */
  async updateStatus(
    id: string,
    userId: string,
    status: DocumentStatus
  ): Promise<DocumentRow> {
    try {
      const { data, error } = await (this.client.from('documents') as ReturnType<SupabaseClient<Database>['from']>)
        .update({ status })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        logger.error('Failed to update document status', {
          module: 'DocumentRepository',
          operation: 'updateStatus',
          documentId: id,
          userId,
        });
        throw new DatabaseError(`Failed to update status: ${error.message}`, error);
      }

      return data as DocumentRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error updating status', err);
    }
  }

  /**
   * Deletes a document record by ID.
   */
  async delete(id: string, userId: string): Promise<void> {
    try {
      const { error } = await this.client
        .from('documents')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        logger.error('Failed to delete document record', {
          module: 'DocumentRepository',
          operation: 'delete',
          documentId: id,
          userId,
        });
        throw new DatabaseError(`Failed to delete document: ${error.message}`, error);
      }
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error deleting document', err);
    }
  }
}
