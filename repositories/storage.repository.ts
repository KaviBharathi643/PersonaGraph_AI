import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';
import { STORAGE_BUCKETS } from '@/lib/constants/storage';
import { StorageError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class StorageRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Uploads a file buffer/blob to private Supabase storage bucket.
   */
  async uploadFile(
    storagePath: string,
    fileBuffer: ArrayBuffer | Buffer | Blob,
    mimeType: string
  ): Promise<{ path: string }> {
    const startTime = Date.now();
    try {
      const { data, error } = await this.client.storage
        .from(STORAGE_BUCKETS.USER_DOCUMENTS)
        .upload(storagePath, fileBuffer, {
          contentType: mimeType,
          upsert: false,
        });

      if (error) {
        logger.error('Failed to upload file to storage', {
          module: 'StorageRepository',
          operation: 'uploadFile',
          storagePath,
          errorCode: error.name,
          durationMs: Date.now() - startTime,
        });
        throw new StorageError(`Storage upload failed: ${error.message}`, error);
      }

      return { path: data.path };
    } catch (err) {
      if (err instanceof StorageError) throw err;
      throw new StorageError('Unexpected error uploading to storage', err);
    }
  }

  /**
   * Deletes a file object from private storage bucket.
   */
  async deleteFile(storagePath: string): Promise<void> {
    try {
      const { error } = await this.client.storage
        .from(STORAGE_BUCKETS.USER_DOCUMENTS)
        .remove([storagePath]);

      if (error) {
        logger.error('Failed to delete file from storage', {
          module: 'StorageRepository',
          operation: 'deleteFile',
          storagePath,
        });
        throw new StorageError(`Storage delete failed: ${error.message}`, error);
      }
    } catch (err) {
      if (err instanceof StorageError) throw err;
      throw new StorageError('Unexpected error deleting from storage', err);
    }
  }

  /**
   * Generates a temporary signed URL for a private storage object.
   */
  async createSignedUrl(
    storagePath: string,
    expiresInSeconds: number = 3600
  ): Promise<string> {
    try {
      const { data, error } = await this.client.storage
        .from(STORAGE_BUCKETS.USER_DOCUMENTS)
        .createSignedUrl(storagePath, expiresInSeconds);

      if (error || !data?.signedUrl) {
        logger.error('Failed to generate signed URL', {
          module: 'StorageRepository',
          operation: 'createSignedUrl',
          storagePath,
        });
        throw new StorageError(`Signed URL generation failed: ${error?.message}`, error);
      }

      return data.signedUrl;
    } catch (err) {
      if (err instanceof StorageError) throw err;
      throw new StorageError('Unexpected error generating signed URL', err);
    }
  }
}
