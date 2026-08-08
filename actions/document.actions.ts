'use server';

import { getServerContainer } from '@/services/container';
import { portfolioLinkSchema, documentFilterSchema, PortfolioLinkInput, DocumentFilterInput } from '@/lib/validation/upload.schema';
import { DocumentFileType, DocumentRow } from '@/types/database';
import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/lib/constants/routes';

export interface DocumentActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GetDocumentsData {
  documents: (DocumentRow & { signedUrl?: string })[];
  totalCount: number;
  totalPages: number;
}

/**
 * Server Action for Document File Upload.
 */
export async function uploadDocumentAction(
  formData: FormData
): Promise<DocumentActionResult> {
  try {
    const file = formData.get('file') as File | null;
    const documentType = formData.get('fileType') as DocumentFileType | null;

    if (!file) {
      return { success: false, error: 'No file was selected for upload.' };
    }

    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const documentService = container.getDocumentService();
    const result = await documentService.uploadDocument(user.id, file, documentType || undefined);

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      data: result,
      message: result.isDuplicate
        ? 'Identical document already exists. Reused existing record.'
        : 'Document uploaded successfully.',
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Upload failed';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for Creating Portfolio Link Document.
 */
export async function createPortfolioLinkAction(
  input: PortfolioLinkInput
): Promise<DocumentActionResult> {
  const validation = portfolioLinkSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0]?.message || 'Invalid portfolio link.',
    };
  }

  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const documentService = container.getDocumentService();
    const result = await documentService.createPortfolioLink(
      user.id,
      validation.data.url,
      validation.data.title
    );

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      data: result,
      message: 'Portfolio link added successfully.',
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to add portfolio link';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for Fetching Documents with Pagination & Filters.
 */
export async function getDocumentsAction(
  input: DocumentFilterInput
): Promise<DocumentActionResult<GetDocumentsData>> {
  const validation = documentFilterSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: 'Invalid filter parameters.' };
  }

  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const documentService = container.getDocumentService();
    const result = await documentService.listDocuments({
      userId: user.id,
      ...validation.data,
    });

    return {
      success: true,
      data: result,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch documents';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for Deleting a Document.
 */
export async function deleteDocumentAction(
  documentId: string
): Promise<DocumentActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const documentService = container.getDocumentService();
    await documentService.deleteDocument(documentId, user.id);

    revalidatePath(ROUTES.APP.DOCUMENTS);
    return {
      success: true,
      message: 'Document deleted successfully.',
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to delete document';
    return { success: false, error: errorMessage };
  }
}
