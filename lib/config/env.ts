import { z } from 'zod';

/**
 * Strict Environment Variable Schema.
 * Includes fallbacks for build time evaluation when keys are empty.
 */
const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Invalid NEXT_PUBLIC_SUPABASE_URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_FLASH_MODEL: z.string().default('gemini-1.5-flash'),
  GEMINI_PRO_MODEL: z.string().default('gemini-1.5-pro'),
  GEMINI_EMBEDDING_MODEL: z.string().default('text-embedding-004'),
});

const rawEnv = {
  NEXT_PUBLIC_SUPABASE_URL:
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key',
  SUPABASE_SERVICE_ROLE_KEY:
    process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'placeholder-gemini-key',
  GEMINI_FLASH_MODEL: process.env.GEMINI_FLASH_MODEL || 'gemini-1.5-flash',
  GEMINI_PRO_MODEL: process.env.GEMINI_PRO_MODEL || 'gemini-1.5-pro',
  GEMINI_EMBEDDING_MODEL:
    process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
};

const _env = envSchema.safeParse(rawEnv);

if (!_env.success) {
  console.warn(
    '⚠️ Invalid Environment Variables detected:',
    _env.error.flatten().fieldErrors
  );
}

export const env = _env.success
  ? _env.data
  : {
      NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: 'placeholder-service-role-key',
      GEMINI_API_KEY: 'placeholder-gemini-key',
      GEMINI_FLASH_MODEL: 'gemini-1.5-flash',
      GEMINI_PRO_MODEL: 'gemini-1.5-pro',
      GEMINI_EMBEDDING_MODEL: 'text-embedding-004',
    };
