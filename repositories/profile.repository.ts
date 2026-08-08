import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';
import { Profile, ProfileInsert, ProfileUpdate } from '@/types/profile';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class ProfileRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Retrieves a user profile by ID.
   */
  async getById(id: string): Promise<Profile | null> {
    try {
      const { data, error } = await this.client
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        logger.warn('Failed to fetch profile by ID, returning null fallback', {
          module: 'ProfileRepository',
          operation: 'getById',
          userId: id,
          errorCode: error.code,
        });
        return null;
      }

      return data as Profile | null;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching profile', err);
    }
  }

  /**
   * Creates a new profile record.
   */
  async create(profile: ProfileInsert): Promise<Profile> {
    try {
      const { data, error } = await (this.client.from('profiles') as ReturnType<SupabaseClient<Database>['from']>)
        .insert(profile)
        .select()
        .single();

      if (error) {
        logger.error('Failed to create profile', {
          module: 'ProfileRepository',
          operation: 'create',
          userId: profile.id,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to create profile: ${error.message}`, error);
      }

      return data as Profile;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error creating profile', err);
    }
  }

  /**
   * Updates an existing profile.
   */
  async update(id: string, updates: ProfileUpdate): Promise<Profile> {
    try {
      const { data, error } = await (this.client.from('profiles') as ReturnType<SupabaseClient<Database>['from']>)
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        logger.error('Failed to update profile', {
          module: 'ProfileRepository',
          operation: 'update',
          userId: id,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to update profile: ${error.message}`, error);
      }

      return data as Profile;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error updating profile', err);
    }
  }
}
