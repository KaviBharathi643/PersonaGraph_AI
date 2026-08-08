import { z } from 'zod';
import { SUPPORTED_CATEGORIES } from '@/lib/constants/categorization';
import { extractedEntitySchema } from './entity.schema';

export const categorizationResponseSchema = z.object({
  category: z.enum([
    SUPPORTED_CATEGORIES[0],
    ...SUPPORTED_CATEGORIES.slice(1),
  ] as [string, ...string[]]),
  confidence: z.number().min(0).max(1).default(0.85),
  reasoning: z.string().default('Classified based on document content.'),
  secondaryEntities: z.array(extractedEntitySchema).default([]),
});

export type CategorizationResponse = z.infer<typeof categorizationResponseSchema>;
