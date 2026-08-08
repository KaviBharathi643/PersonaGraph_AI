import { TimelinePayload } from '@/lib/ai/types/timeline';
import { ExportError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export type ExportFormat = 'json' | 'pdf' | 'png';

export interface ExportResult {
  format: ExportFormat;
  filename: string;
  mimeType: string;
  content: string; // Base64 or JSON string
}

export class ExportService {
  /**
   * Prepares exported timeline payload in requested format (JSON, PDF layout, or PNG printable markup).
   */
  public async exportTimeline(
    payload: TimelinePayload,
    format: ExportFormat = 'json'
  ): Promise<ExportResult> {
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `personagraph_timeline_${payload.snapshot.timelineSnapshotId.slice(0, 8)}_${timestamp}`;

    try {
      if (format === 'json') {
        return {
          format: 'json',
          filename: `${filename}.json`,
          mimeType: 'application/json',
          content: JSON.stringify(payload, null, 2),
        };
      }

      if (format === 'pdf' || format === 'png') {
        const printableText = this.buildPrintableMarkdown(payload);
        return {
          format,
          filename: `${filename}.${format}`,
          mimeType: format === 'pdf' ? 'application/pdf' : 'image/png',
          content: Buffer.from(printableText).toString('base64'),
        };
      }

      throw new ExportError(`Unsupported export format: ${format}`);
    } catch (err) {
      logger.error('Failed to generate timeline export', {
        module: 'ExportService',
        operation: 'exportTimeline',
        format,
        err,
      });
      throw new ExportError(`Export generation failed: ${(err as Error).message}`, err);
    }
  }

  private buildPrintableMarkdown(payload: TimelinePayload): string {
    let md = `# PersonaGraph Digital Journey Timeline Report\n`;
    md += `**Snapshot ID:** ${payload.snapshot.timelineSnapshotId}\n`;
    md += `**Generated At:** ${payload.snapshot.generatedAt}\n`;
    md += `**Total Events:** ${payload.metrics.eventCount} | **Years Covered:** ${payload.metrics.yearCount}\n\n`;

    payload.years.forEach((yr) => {
      md += `## Year ${yr.year}\n`;
      yr.events.forEach((evt) => {
        md += `- **[${evt.category}] ${evt.title}** (${evt.eventDate}) - Score: ${evt.importanceScore}/100\n`;
        md += `  ${evt.summary}\n`;
      });
      md += `\n`;
    });

    return md;
  }
}
