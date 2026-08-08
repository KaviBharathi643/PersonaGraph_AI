import { IRelationshipProvider } from './relationship-provider';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { geminiClient } from '@/lib/gemini/client';
import { AI_MODELS, DEFAULT_AI_TIMEOUT_MS } from '@/lib/constants/ai';
import { GeminiResponseError, RateLimitError, TimeoutError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class GeminiRelationshipProvider implements IRelationshipProvider {
  public readonly name = 'Google Gemini Pro';
  public readonly defaultModel = AI_MODELS.PRO;

  async inferRelationships(
    prompt: string,
    timeoutMs: number = 60000 // 60 seconds timeout for reasoning
  ): Promise<AIResponsePayload> {
    const startTime = Date.now();

    try {
      const result = await geminiClient.generateContent(
        this.defaultModel,
        prompt,
        undefined,
        undefined,
        timeoutMs
      );

      const durationMs = Date.now() - startTime;
      let jsonOutput: Record<string, unknown> | undefined;

      try {
        const cleanText = result.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        jsonOutput = JSON.parse(cleanText);
      } catch (parseErr) {
        logger.warn('Gemini Pro relationship response was not valid JSON', {
          module: 'GeminiRelationshipProvider',
          operation: 'inferRelationships',
          textSnippet: result.text.slice(0, 200),
        });
      }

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
        model: this.defaultModel,
        durationMs,
        tokenUsage,
      };
    } catch (err: any) {
      const errorMessage = err.message || 'Gemini Pro relationship reasoning failed';

      if (errorMessage.includes('429') || errorMessage.toLowerCase().includes('rate limit')) {
        throw new RateLimitError('Gemini API rate limit exceeded during relationship reasoning.', err);
      }
      if (errorMessage.toLowerCase().includes('timed out')) {
        throw new TimeoutError('Gemini API request timed out during relationship reasoning.', err);
      }

      throw new GeminiResponseError(`Gemini Relationship Provider failed: ${errorMessage}`, err);
    }
  }
}
