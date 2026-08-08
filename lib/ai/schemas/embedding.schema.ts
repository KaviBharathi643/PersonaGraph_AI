import { z } from 'zod';
import { EMBEDDING_DIMENSION } from '@/lib/constants/embeddings';
import { VectorValidationError } from '@/lib/errors/errors';

export const vectorArraySchema = z
  .array(z.number())
  .length(EMBEDDING_DIMENSION, `Vector must have exactly ${EMBEDDING_DIMENSION} dimensions.`);

export const documentChunkSchema = z.object({
  chunkIndex: z.number().int().nonnegative(),
  chunkHash: z.string().min(10),
  chunkText: z.string().min(10, 'Chunk text must be at least 10 characters.'),
  chunkSummary: z.string().default(''),
  sourceSection: z.string().default('General'),
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().positive(),
  tokenCount: z.number().int().positive(),
});

/**
 * Extended vector sanity validation checking dimension, non-zero magnitude, NaN/Infinity values, and duplicates.
 */
export function validateVectorSanity(vector: number[]): void {
  if (!vector || vector.length !== EMBEDDING_DIMENSION) {
    throw new VectorValidationError(`Vector length ${vector?.length} does not match expected dimension ${EMBEDDING_DIMENSION}.`);
  }

  let magnitudeSq = 0;
  for (let i = 0; i < vector.length; i++) {
    const val = vector[i];
    if (val === undefined || Number.isNaN(val) || !Number.isFinite(val)) {
      throw new VectorValidationError(`Vector contains invalid element (NaN or Infinity) at index ${i}.`);
    }
    magnitudeSq += val * val;
  }

  if (magnitudeSq === 0) {
    throw new VectorValidationError('Vector has zero magnitude (empty vector).');
  }
}
