import { z } from 'zod';
import { SUPPORTED_RELATIONSHIP_TYPES } from '@/lib/constants/relationships';

export const singleRelationshipSchema = z
  .object({
    sourceDocumentId: z.string().uuid('Invalid source document UUID.'),
    targetDocumentId: z.string().uuid('Invalid target document UUID.'),
    relationshipType: z.enum(SUPPORTED_RELATIONSHIP_TYPES as unknown as [string, ...string[]]),
    confidence: z.number().min(0).max(1).default(0.85),
    explanation: z.string().min(5, 'Explanation must be at least 5 characters.'),
    supportingEntities: z.array(z.string()).default([]),
  })
  .refine((data) => data.sourceDocumentId !== data.targetDocumentId, {
    message: 'Self-loops are not allowed (source document cannot link to itself).',
    path: ['targetDocumentId'],
  });

export const relationshipResponseSchema = z.object({
  relationships: z.array(singleRelationshipSchema).default([]),
});

export type SingleRelationshipInput = z.infer<typeof singleRelationshipSchema>;
export type RelationshipResponseInput = z.infer<typeof relationshipResponseSchema>;
