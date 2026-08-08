import { env } from '@/lib/config/env';

/**
 * Gemini Client Architectural Foundation.
 * Reserved for AI services in subsequent modules.
 */
export function getGeminiApiKey(): string {
  return env.GEMINI_API_KEY;
}

export const aiConfig = {
  apiKey: env.GEMINI_API_KEY,
  flashModel: env.GEMINI_FLASH_MODEL,
  proModel: env.GEMINI_PRO_MODEL,
  embeddingModel: env.GEMINI_EMBEDDING_MODEL,
};
