import { DocumentFileType } from '@/types/database';
import { ParsedDocument } from '@/lib/ai/types/parsed-document';
import { AIResponsePayload } from '@/lib/ai/types/ai-response';

export interface ParseOptions {
  documentType: DocumentFileType;
  originalFilename?: string | null;
  fileBuffer?: Buffer;
  mimeType?: string;
  durationMs: number;
}

export abstract class BaseParser {
  public abstract readonly supportedType: DocumentFileType | 'generic';
  public abstract readonly promptVersion: string;

  public abstract parseResponse(
    response: AIResponsePayload,
    options: ParseOptions
  ): ParsedDocument;
}
