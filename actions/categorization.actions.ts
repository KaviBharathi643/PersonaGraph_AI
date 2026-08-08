'use server';

import { getServerContainer } from '@/services/container';
import { DocumentCategory } from '@/types/database';
import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/lib/constants/routes';

export interface CategorizationActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

/**
 * Server Action for manually triggering document categorization.
 */
export async function categorizeDocumentAction(
  documentId: string,
  forceRecategorize: boolean = false
): Promise<CategorizationActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const categorizationService = container.getCategorizationService();
    await categorizationService.categorizeDocument(documentId, user.id, { forceRecategorize });

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      message: 'Document categorization completed successfully.',
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Categorization failed';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for manual category override with audit history logging.
 */
export async function overrideCategoryAction(
  documentId: string,
  newCategory: DocumentCategory,
  reason?: string
): Promise<CategorizationActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const categorizationService = container.getCategorizationService();
    await categorizationService.overrideCategory(documentId, user.id, newCategory, reason);

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      message: `Category updated to "${newCategory}". Audit log recorded.`,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Category override failed';
    return { success: false, error: errorMessage };
  }
}
