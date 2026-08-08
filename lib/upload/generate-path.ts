/**
 * Centralized Storage Path Generator.
 * Format: {userId}/documents/{YYYY}/{MM}/{uuid}_{originalFilename}
 */
export function generateStoragePath(
  userId: string,
  originalFilename: string
): { storagePath: string; uniqueFilename: string } {
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const uuid = crypto.randomUUID();

  // Clean filename to prevent storage path issues
  const cleanFilename = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueFilename = `${uuid}_${cleanFilename}`;
  const storagePath = `${userId}/documents/${year}/${month}/${uniqueFilename}`;

  return { storagePath, uniqueFilename };
}
