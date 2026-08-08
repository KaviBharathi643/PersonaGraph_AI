/**
 * Centralized Module 2 Upload Constants & Limits.
 */
export const UPLOAD_LIMITS = {
  MAX_FILES_PER_BATCH: 5,
  MAX_INPUT_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
  TARGET_COMPRESSED_IMAGE_SIZE_BYTES: 300 * 1024, // 300KB
  MAX_PORTFOLIO_URL_LENGTH: 2048,
} as const;

export const UPLOAD_STATUS = {
  UPLOADING: 'UPLOADING',
  OPTIMIZING: 'OPTIMIZING',
  SCANNING: 'SCANNING', // Reserved for future malware scanning
  VALIDATING: 'VALIDATING',
  STORING: 'STORING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type UploadStatus = keyof typeof UPLOAD_STATUS;

export const DOCUMENT_STATUS = {
  PENDING: 'pending',
  PARSED: 'parsed',
  CATEGORIZED: 'categorized',
  EMBEDDED: 'embedded',
  FAILED: 'failed',
} as const;

export type DocumentStatus = (typeof DOCUMENT_STATUS)[keyof typeof DOCUMENT_STATUS];

export const FILE_TYPES = {
  CERTIFICATE: 'certificate',
  RESUME: 'resume',
  PROJECT_REPORT: 'project_report',
  INTERNSHIP_LETTER: 'internship_letter',
  PORTFOLIO_LINK: 'portfolio_link',
  OTHER: 'other',
} as const;

export type FileType = (typeof FILE_TYPES)[keyof typeof FILE_TYPES];

export const SUPPORTED_MIME_TYPES = {
  PDF: 'application/pdf',
  PNG: 'image/png',
  JPEG: 'image/jpeg',
  JPG: 'image/jpeg',
  WEBP: 'image/webp',
} as const;

export const COMPRESSIBLE_MIME_TYPES = [
  SUPPORTED_MIME_TYPES.PNG,
  SUPPORTED_MIME_TYPES.JPEG,
  SUPPORTED_MIME_TYPES.WEBP,
];
