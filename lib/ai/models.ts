import { env } from '@/lib/config/env';

/**
 * Gemini Model Name Constants.
 */
export const GEMINI_MODELS = {
  FLASH: env.GEMINI_FLASH_MODEL,
  PRO: env.GEMINI_PRO_MODEL,
  EMBEDDING: env.GEMINI_EMBEDDING_MODEL,
} as const;

export type GeminiModelType = keyof typeof GEMINI_MODELS;
