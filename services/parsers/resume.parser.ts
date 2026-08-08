import { BaseParser, ParseOptions } from './base.parser';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { resumeFieldsSchema } from '@/lib/ai/schemas/parsed-fields.schema';
import { RESUME_PROMPT_VERSION } from '@/lib/ai/prompts/resume.prompt';
import { PARSER_VERSION } from '@/lib/constants/ai';

export class ResumeParser extends BaseParser {
  public readonly supportedType = 'resume';
  public readonly promptVersion = RESUME_PROMPT_VERSION;

  public parseResponse(response: AIResponsePayload, options: ParseOptions): ParsedDocument {
    const json = response.jsonOutput || {};
    const parsedFields = resumeFieldsSchema.parse(json);

    let eventDate: string | null = null;
    let eventDateConfidence: number | null = null;

    if (parsedFields.mostRecentDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedFields.mostRecentDate)) {
      eventDate = parsedFields.mostRecentDate;
      eventDateConfidence = parsedFields.confidence;
    } else if (parsedFields.experience && parsedFields.experience.length > 0) {
      const firstExpDate = parsedFields.experience[0]?.startDate;
      if (firstExpDate && /^\d{4}-\d{2}-\d{2}$/.test(firstExpDate)) {
        eventDate = firstExpDate;
        eventDateConfidence = 0.75;
      }
    }

    const summaryText = `Resume of ${parsedFields.fullName}. ${parsedFields.headline || ''}. Skills: ${parsedFields.skills.join(', ')}`;

    return {
      documentType: 'resume',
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
