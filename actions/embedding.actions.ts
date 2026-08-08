'use server';

import { getServerContainer } from '@/services/container';
import { VectorMatchResult } from '@/lib/ai/types/embedding';
import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/lib/constants/routes';

export interface EmbeddingActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/**
 * Server Action for manually triggering or re-generating document vector embeddings.
 */
export async function generateEmbeddingsAction(
  documentId: string,
  forceReembed: boolean = false
): Promise<EmbeddingActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const embeddingService = container.getEmbeddingService();
    const rows = await embeddingService.generateEmbeddings(documentId, user.id, { forceReembed });

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      message: `Generated ${rows.length} 768d vector embeddings.`,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Embedding generation failed';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for executing semantic vector similarity search using PostgreSQL match_embeddings RPC.
 */
export async function matchEmbeddingsAction(
  queryText: string,
  threshold: number = 0.6,
  matchCount: number = 5,
  category?: string
): Promise<EmbeddingActionResult<VectorMatchResult[]>> {
  if (!queryText || queryText.trim().length === 0) {
    return { success: false, error: 'Query text cannot be empty.' };
  }

  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    // Embed query string using Gemini embedding provider
    const provider = container.getGeminiEmbeddingProvider();
    const { vector } = await provider.embedText(queryText);

    // Search PostgreSQL vector database via RPC
    const embeddingRepo = container.getEmbeddingRepository();
    const matches = await embeddingRepo.matchEmbeddings(
      vector,
      threshold,
      matchCount,
      user.id,
      category
    );

    return {
      success: true,
      data: matches,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Vector search failed';
    return { success: false, error: errorMessage };
  }
}
