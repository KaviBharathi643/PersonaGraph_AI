import { createBrowserClient } from '@supabase/ssr';
import { env } from '@/lib/config/env';
import { Database } from '@/types/database';

/**
 * Creates a browser-side Supabase client using @supabase/ssr.
 */
export function createClient() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
