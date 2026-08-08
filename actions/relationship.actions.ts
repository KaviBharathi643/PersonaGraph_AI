'use server';

import { getServerContainer } from '@/services/container';
import { GraphData } from '@/lib/ai/types/relationship';
import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/lib/constants/routes';

export interface RelationshipActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/**
 * Server Action for manually triggering or refreshing relationship inference across user documents.
 */
export async function inferRelationshipsAction(
  forceRefresh: boolean = true
): Promise<RelationshipActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const relationshipService = container.getRelationshipService();
    const edges = await relationshipService.checkBatchAndInfer(user.id, { forceRefresh });

    revalidatePath('/graph');
    return {
      success: true,
      message: `Relationship reasoning complete. Graph contains ${edges.length} connections.`,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Relationship inference failed';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for fetching complete Knowledge Graph data payload (nodes, edges, metrics).
 */
export async function getGraphDataAction(): Promise<RelationshipActionResult<GraphData>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const relationshipService = container.getRelationshipService();
    const graphData = await relationshipService.getGraphData(user.id);

    return {
      success: true,
      data: graphData,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch graph data';
    return { success: false, error: errorMessage };
  }
}
