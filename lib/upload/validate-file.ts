import { UPLOAD_LIMITS, SUPPORTED_MIME_TYPES } from '@/lib/constants/upload';
import { isSupportedMimeType, getExtensionFromFilename } from './mime';
import { ValidationError } from '@/lib/errors/errors';

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates file constraints (size, MIME type, extension).
 */
export function validateFileConstraints(file: {
  name: string;
  size: number;
  type: string;
}): FileValidationResult {
  if (!file || !file.name) {
    return { isValid: false, error: 'File is missing or invalid.' };
  }

  if (file.size > UPLOAD_LIMITS.MAX_INPUT_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      error: `File size exceeds maximum allowed limit of ${UPLOAD_LIMITS.MAX_INPUT_FILE_SIZE_BYTES / (1024 * 1024)}MB.`,
    };
  }

  if (!isSupportedMimeType(file.type)) {
    const ext = getExtensionFromFilename(file.name);
    if (!['pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      return {
        isValid: false,
        error: `Unsupported file type "${file.type || ext}". Only PDF, PNG, JPG, JPEG, and WEBP files are allowed.`,
      };
    }
  }

  return { isValid: true };
}
