import { BaseParser, ParseOptions } from './base.parser';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { genericFieldsSchema } from '@/lib/ai/schemas/parsed-fields.schema';
import { GENERIC_PROMPT_VERSION } from '@/lib/ai/prompts/generic.prompt';
import { PARSER_VERSION } from '@/lib/constants/ai';

export class GenericParser extends BaseParser {
  public readonly supportedType = 'generic';
  public readonly promptVersion = GENERIC_PROMPT_VERSION;

  public parseResponse(response: AIResponsePayload, options: ParseOptions): ParsedDocument {
    const json = response.jsonOutput || {};
    const parsedFields = genericFieldsSchema.parse(json);

    let eventDate: string | null = null;
    let eventDateConfidence: number | null = null;

    if (parsedFields.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedFields.eventDate)) {
      eventDate = parsedFields.eventDate;
      eventDateConfidence = parsedFields.confidence;
    }

    return {
      documentType: options.documentType || 'other',
      overallConfidence: parsedFields.confidence,
      extractedText: parsedFields.extractedText || response.rawContent || parsedFields.summary,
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
