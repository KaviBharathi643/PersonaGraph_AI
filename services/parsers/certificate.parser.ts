import { BaseParser, ParseOptions } from './base.parser';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';
import { certificateFieldsSchema } from '@/lib/ai/schemas/parsed-fields.schema';
import { CERTIFICATE_PROMPT_VERSION } from '@/lib/ai/prompts/certificate.prompt';
import { PARSER_VERSION } from '@/lib/constants/ai';

export class CertificateParser extends BaseParser {
  public readonly supportedType = 'certificate';
  public readonly promptVersion = CERTIFICATE_PROMPT_VERSION;

  public parseResponse(response: AIResponsePayload, options: ParseOptions): ParsedDocument {
    const json = response.jsonOutput || {};
    const parsedFields = certificateFieldsSchema.parse(json);

    let eventDate: string | null = null;
    let eventDateConfidence: number | null = null;

    if (parsedFields.issueDate && /^\d{4}-\d{2}-\d{2}$/.test(parsedFields.issueDate)) {
      eventDate = parsedFields.issueDate;
      eventDateConfidence = parsedFields.confidence;
    }

    const summaryText = `Certificate "${parsedFields.title}" issued by ${parsedFields.issuer}. Skills: ${parsedFields.skills.join(', ')}`;

    return {
      documentType: 'certificate',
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
