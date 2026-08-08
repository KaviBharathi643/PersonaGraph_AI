'use server';

import { getServerContainer } from '@/services/container';
import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/lib/constants/routes';

export interface ParseActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

/**
 * Server Action for manually triggering or retrying document AI parsing.
 */
export async function parseDocumentAction(
  documentId: string,
  forceReparse: boolean = false
): Promise<ParseActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const parseService = container.getParseService();
    await parseService.parseDocument(documentId, user.id, { forceReparse });

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      message: 'AI document parsing completed successfully.',
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'AI parsing failed';
    return { success: false, error: errorMessage };
  }
}
