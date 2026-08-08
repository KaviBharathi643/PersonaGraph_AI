import { SupabaseClient, User, Session } from '@supabase/supabase-js';
import { Database } from '@/types/database';
import { ProfileRepository } from '@/repositories/profile.repository';
import { LoginInput, SignupInput } from '@/lib/validation/auth.schema';
import { AuthenticationError, DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';
import { ROUTES } from '@/lib/constants/routes';

export class AuthService {
  constructor(
    private readonly client: SupabaseClient<Database>,
    private readonly profileRepo: ProfileRepository
  ) {}

  /**
   * Retrieves current authenticated user session.
   */
  async getSession(): Promise<{ user: User | null; session: Session | null }> {
    try {
      const {
        data: { session },
        error,
      } = await this.client.auth.getSession();

      if (error) {
        logger.warn('Failed to retrieve auth session', {
          module: 'AuthService',
          operation: 'getSession',
          errorCode: error.code,
        });
        return { user: null, session: null };
      }

      return { user: session?.user ?? null, session };
    } catch (err) {
      logger.error('Unexpected error in getSession', {
        module: 'AuthService',
        operation: 'getSession',
        err,
      });
      return { user: null, session: null };
    }
  }

  /**
   * Registers a new user with Email and Password.
   */
  async signUp(input: SignupInput, origin: string): Promise<{ user: User | null; session: Session | null }> {
    const startTime = Date.now();
    logger.info('Executing email/password sign up', {
      module: 'AuthService',
      operation: 'signUp',
      email: input.email,
    });

    const { data, error } = await this.client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${origin}${ROUTES.AUTH.CALLBACK}`,
        data: {
          full_name: input.fullName,
          headline: input.headline || null,
        },
      },
    });

    if (error) {
      logger.error('Sign up failed', {
        module: 'AuthService',
        operation: 'signUp',
        errorCode: error.code,
        durationMs: Date.now() - startTime,
      });
      throw new AuthenticationError(error.message);
    }

    if (data.user) {
      // Ensure profile record exists
      try {
        const existingProfile = await this.profileRepo.getById(data.user.id);
        if (!existingProfile) {
          await this.profileRepo.create({
            id: data.user.id,
            full_name: input.fullName,
            headline: input.headline || null,
            avatar_url: null,
          });
        }
      } catch (profileErr) {
        logger.warn('Profile creation fallback notice (trigger may have executed)', {
          module: 'AuthService',
          operation: 'signUp',
          userId: data.user.id,
        });
      }
    }

    return { user: data.user, session: data.session };
  }

  /**
   * Logs in an existing user with Email and Password.
   */
  async signInWithPassword(input: LoginInput): Promise<{ user: User; session: Session }> {
    const startTime = Date.now();
    logger.info('Executing email/password sign in', {
      module: 'AuthService',
      operation: 'signInWithPassword',
      email: input.email,
    });

    const { data, error } = await this.client.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error) {
      logger.error('Sign in failed', {
        module: 'AuthService',
        operation: 'signInWithPassword',
        errorCode: error.code,
        durationMs: Date.now() - startTime,
      });
      throw new AuthenticationError(error.message);
    }

    return { user: data.user, session: data.session };
  }

  /**
   * Initiates Google OAuth Sign-In flow.
   */
  async signInWithGoogle(origin: string): Promise<{ url: string | null }> {
    const { data, error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}${ROUTES.AUTH.CALLBACK}`,
      },
    });

    if (error) {
      logger.error('Google OAuth sign in failed', {
        module: 'AuthService',
        operation: 'signInWithGoogle',
        errorCode: error.code,
      });
      throw new AuthenticationError(error.message);
    }

    return { url: data.url };
  }

  /**
   * Logs out current authenticated user.
   */
  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) {
      logger.error('Sign out failed', {
        module: 'AuthService',
        operation: 'signOut',
        errorCode: error.code,
      });
      throw new AuthenticationError(error.message);
    }
  }
}
