import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/config/env';
import { Database } from '@/types/database';

/**
 * Server-only Supabase client with Service Role privileges.
 * NEVER import into Client Components.
 */
export const supabaseAdmin = createClient<Database>(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);
