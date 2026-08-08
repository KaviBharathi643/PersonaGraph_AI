import { z } from 'zod';

export const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1),
  GEMINI_FLASH_MODEL: z.string().default('gemini-1.5-flash'),
  GEMINI_PRO_MODEL: z.string().default('gemini-1.5-pro'),
  GEMINI_EMBEDDING_MODEL: z.string().default('text-embedding-004'),
});
