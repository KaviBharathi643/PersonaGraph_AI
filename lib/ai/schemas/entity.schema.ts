import { z } from 'zod';

export const extractedEntitySchema = z.object({
  entityType: z.string().default('technology'),
  entityName: z.string().min(1),
  confidence: z.number().min(0).max(1).default(0.9),
  sourceSpan: z.string().nullable().optional(),
});

export type ExtractedEntityInput = z.infer<typeof extractedEntitySchema>;
