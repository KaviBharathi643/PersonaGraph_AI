/**
 * Storage Bucket & File Constraint Constants.
 */
export const STORAGE_BUCKETS = {
  USER_DOCUMENTS: 'user_documents',
} as const;

export const FILE_CONSTRAINTS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
  MAX_IMAGE_SIZE_BYTES: 300 * 1024, // 300KB after compression
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
  ],
} as const;
