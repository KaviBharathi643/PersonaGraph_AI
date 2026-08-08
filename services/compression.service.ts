import { compressImageIfRequired, ImageCompressionResult } from '@/lib/upload/compress-image';
import { logger } from '@/lib/logger/logger';

export class CompressionService {
  /**
   * Optimizes file image if compressible, logging performance metrics.
   */
  async process(file: File): Promise<ImageCompressionResult> {
    const startTime = Date.now();
    logger.info('Processing file for potential image compression', {
      module: 'CompressionService',
      operation: 'process',
      filename: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
    });

    const result = await compressImageIfRequired(file);

    if (result.compressionRatioPercent > 0) {
      logger.info('Image compressed successfully', {
        module: 'CompressionService',
        operation: 'process',
        filename: file.name,
        originalSizeBytes: result.originalSizeBytes,
        compressedSizeBytes: result.compressedSizeBytes,
        compressionRatioPercent: result.compressionRatioPercent,
        durationMs: result.durationMs,
      });
    }

    return result;
  }
}
