import { ParseService } from '@/services/parse.service';
import { logger } from '@/lib/logger/logger';

export class PipelineOrchestrator {
  constructor(private readonly parseService: ParseService) {}

  /**
   * Automatically triggers document parsing upon upload completion.
   */
  async handleDocumentUploaded(documentId: string, userId: string): Promise<void> {
    logger.info('Pipeline Orchestrator received document upload event', {
      module: 'PipelineOrchestrator',
      operation: 'handleDocumentUploaded',
      documentId,
      userId,
    });

    try {
      await this.parseService.parseDocument(documentId, userId);
    } catch (err) {
      logger.error('Pipeline Orchestrator error during document parsing execution', {
        module: 'PipelineOrchestrator',
        operation: 'handleDocumentUploaded',
        documentId,
        userId,
        err,
      });
    }
  }
}
