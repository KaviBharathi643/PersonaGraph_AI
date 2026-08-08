import { UPLOAD_LIMITS } from '@/lib/constants/upload';
import { isCompressibleImage } from './mime';

export interface ImageCompressionResult {
  file: File;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  compressionRatioPercent: number;
  durationMs: number;
}

/**
 * Client-side canvas image compressor.
 * Iteratively optimizes images to <300KB while maintaining aspect ratio and visual quality.
 */
export async function compressImageIfRequired(
  file: File
): Promise<ImageCompressionResult> {
  const startTime = Date.now();
  const originalSizeBytes = file.size;

  // If file is not a compressible image or is already under 300KB, return as-is
  if (!isCompressibleImage(file.type) || originalSizeBytes <= UPLOAD_LIMITS.TARGET_COMPRESSED_IMAGE_SIZE_BYTES) {
    return {
      file,
      originalSizeBytes,
      compressedSizeBytes: originalSizeBytes,
      compressionRatioPercent: 0,
      durationMs: Date.now() - startTime,
    };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = async () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Downscale dimensions if resolution is excessively high (> 2048px)
        const MAX_DIMENSION = 2048;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return resolve({
            file,
            originalSizeBytes,
            compressedSizeBytes: originalSizeBytes,
            compressionRatioPercent: 0,
            durationMs: Date.now() - startTime,
          });
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.85;
        let blob: Blob | null = null;

        // Iterative quality reduction to reach target size under 300KB
        while (quality >= 0.3) {
          blob = await new Promise<Blob | null>((res) =>
            canvas.toBlob((b) => res(b), 'image/jpeg', quality)
          );

          if (blob && blob.size <= UPLOAD_LIMITS.TARGET_COMPRESSED_IMAGE_SIZE_BYTES) {
            break;
          }
          quality -= 0.15;
        }

        if (!blob) {
          return resolve({
            file,
            originalSizeBytes,
            compressedSizeBytes: originalSizeBytes,
            compressionRatioPercent: 0,
            durationMs: Date.now() - startTime,
          });
        }

        const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });

        const compressedSizeBytes = compressedFile.size;
        const compressionRatioPercent = Math.round(
          ((originalSizeBytes - compressedSizeBytes) / originalSizeBytes) * 100
        );

        resolve({
          file: compressedFile,
          originalSizeBytes,
          compressedSizeBytes,
          compressionRatioPercent,
          durationMs: Date.now() - startTime,
        });
      };

      img.onerror = () => {
        reject(new Error('Failed to load image for compression.'));
      };
    };

    reader.onerror = () => {
      reject(new Error('Failed to read image file.'));
    };
  });
}
