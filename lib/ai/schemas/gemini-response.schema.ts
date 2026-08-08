import { z } from 'zod';

export const geminiRawResponseSchema = z.object({
  rawContent: z.string(),
  jsonOutput: z.record(z.unknown()).optional(),
  model: z.string(),
  durationMs: z.number(),
  tokenUsage: z
    .object({
      promptTokens: z.number().optional(),
      completionTokens: z.number().optional(),
      totalTokens: z.number().optional(),
    })
    .optional(),
});

export type GeminiRawResponse = z.infer<typeof geminiRawResponseSchema>;
