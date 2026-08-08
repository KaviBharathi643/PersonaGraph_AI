'use server';

import { getServerContainer } from '@/services/container';
import { SearchResultPayload, SearchQueryOptions } from '@/lib/ai/types/retrieval';

export interface SearchActionResult {
  success: boolean;
  data?: SearchResultPayload;
  message?: string;
  error?: string;
}

/**
 * Server Action for executing smart natural language search & RAG synthesis.
 */
export async function searchAction(
  queryText: string,
  options: SearchQueryOptions = {}
): Promise<SearchActionResult> {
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

    const retrievalService = container.getRetrievalService();
    const payload = await retrievalService.search(user.id, queryText, options);

    return {
      success: true,
      data: payload,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Smart search execution failed';
    return { success: false, error: errorMessage };
  }
}
