import { BaseParser, ParseOptions } from './base.parser';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { projectFieldsSchema } from '@/lib/ai/schemas/parsed-fields.schema';
import { PROJECT_PROMPT_VERSION } from '@/lib/ai/prompts/project.prompt';
import { PARSER_VERSION } from '@/lib/constants/ai';

export class ProjectParser extends BaseParser {
  public readonly supportedType = 'project_report';
  public readonly promptVersion = PROJECT_PROMPT_VERSION;

  public parseResponse(response: AIResponsePayload, options: ParseOptions): ParsedDocument {
    const json = response.jsonOutput || {};
    const parsedFields = projectFieldsSchema.parse(json);

    let eventDate: string | null = null;
    let eventDateConfidence: number | null = null;

    if (parsedFields.completionDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedFields.completionDate)) {
      eventDate = parsedFields.completionDate;
      eventDateConfidence = parsedFields.confidence;
    }

    const summaryText = `Project "${parsedFields.title}". ${parsedFields.summary}. Tech: ${parsedFields.technologies.join(', ')}`;

    return {
      documentType: 'project_report',
      overallConfidence: parsedFields.confidence,
      extractedText: response.rawContent || summaryText,
      structuredFields: parsedFields as Record<string, unknown>,
      eventDate,
      eventDateConfidence,
      metadata: {
        parserVersion: PARSER_VERSION,
        promptVersion: this.promptVersion,
        aiModel: response.model,
        parsedAt: new Date().toISOString(),
        processingDurationMs: response.durationMs,
        retryCount: 0,
        tokenUsage: response.tokenUsage,
      },
    };
  }
}
