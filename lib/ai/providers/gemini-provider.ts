import { IAIProvider } from './ai-provider';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { geminiClient } from '@/lib/gemini/client';
import { AI_MODELS, DEFAULT_AI_TIMEOUT_MS } from '@/lib/constants/ai';
import { GeminiResponseError, RateLimitError, TimeoutError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class GeminiProvider implements IAIProvider {
  public readonly name = 'Google Gemini';
  public readonly defaultModel = AI_MODELS.FLASH;

  async generateStructuredData(
    prompt: string,
    fileBuffer?: Buffer,
    mimeType?: string,
    model: string = this.defaultModel,
    timeoutMs: number = DEFAULT_AI_TIMEOUT_MS
  ): Promise<AIResponsePayload> {
    const startTime = Date.now();

    try {
      const result = await geminiClient.generateContent(
        model,
        prompt,
        fileBuffer,
        mimeType,
        timeoutMs
      );

      const durationMs = Date.now() - startTime;
      let jsonOutput: Record<string, unknown> | undefined;

      try {
        // Clean JSON text (removing markdown codeblocks if present)
        const cleanText = result.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        jsonOutput = JSON.parse(cleanText);
      } catch (parseErr) {
        logger.warn('Gemini response was not valid JSON', {
          module: 'GeminiProvider',
          operation: 'generateStructuredData',
          textSnippet: result.text.slice(0, 200),
        });
      }

      // Token usage extraction from Gemini API metadata
      const usageMetadata = result.rawResponse?.usageMetadata;
      const tokenUsage = usageMetadata
        ? {
            promptTokens: usageMetadata.promptTokenCount || 0,
            completionTokens: usageMetadata.candidatesTokenCount || 0,
            totalTokens: usageMetadata.totalTokenCount || 0,
          }
        : undefined;

      return {
        rawContent: result.text,
        jsonOutput,
        model,
        durationMs,
        tokenUsage,
      };
    } catch (err: any) {
      const errorMessage = err.message || 'Gemini execution error';

      if (errorMessage.includes('429') || errorMessage.toLowerCase().includes('rate limit')) {
        throw new RateLimitError('Gemini API rate limit exceeded.', err);
      }
      if (errorMessage.toLowerCase().includes('timed out')) {
        throw new TimeoutError('Gemini API request timed out.', err);
      }

      throw new GeminiResponseError(`Gemini Provider execution failed: ${errorMessage}`, err);
    }
  }
}
