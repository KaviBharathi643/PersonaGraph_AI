import { BaseParser, ParseOptions } from './base.parser';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { internshipFieldsSchema } from '@/lib/ai/schemas/parsed-fields.schema';
import { INTERNSHIP_PROMPT_VERSION } from '@/lib/ai/prompts/internship.prompt';
import { PARSER_VERSION } from '@/lib/constants/ai';

export class InternshipParser extends BaseParser {
  public readonly supportedType = 'internship_letter';
  public readonly promptVersion = INTERNSHIP_PROMPT_VERSION;

  public parseResponse(response: AIResponsePayload, options: ParseOptions): ParsedDocument {
    const json = response.jsonOutput || {};
    const parsedFields = internshipFieldsSchema.parse(json);

    let eventDate: string | null = null;
    let eventDateConfidence: number | null = null;

    if (parsedFields.startDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedFields.startDate)) {
      eventDate = parsedFields.startDate;
      eventDateConfidence = parsedFields.confidence;
    }

    const summaryText = `Internship at ${parsedFields.organization} as ${parsedFields.role}. ${parsedFields.summary}`;

    return {
      documentType: 'internship_letter',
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
