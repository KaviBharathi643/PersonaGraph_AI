import { SUPPORTED_MIME_TYPES, COMPRESSIBLE_MIME_TYPES } from '@/lib/constants/upload';

/**
 * MIME Type Helper Utilities.
 */
export function isSupportedMimeType(mimeType: string): boolean {
  const supportedValues: string[] = Object.values(SUPPORTED_MIME_TYPES);
  return supportedValues.includes(mimeType);
}

export function isCompressibleImage(mimeType: string): boolean {
  const compressibleValues: string[] = COMPRESSIBLE_MIME_TYPES;
  return compressibleValues.includes(mimeType);
}

export function getExtensionFromFilename(filename: string): string {
  const parts = filename.split('.');
  if (parts.length <= 1) return '';
  return parts.pop()?.toLowerCase() || '';
}

export function getFileTypeFromExtension(extension: string): string {
  const ext = extension.toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return 'image';
  return 'other';
}
