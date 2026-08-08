import { DocumentFileType } from '@/types/database';

export interface ParsedDocument<T = Record<string, unknown>> {
  documentType: DocumentFileType;
  overallConfidence: number;
  extractedText: string;
  structuredFields: T;
  eventDate: string | null;
  eventDateConfidence: number | null;
  metadata: {
    parserVersion: string;
    promptVersion: string;
    aiModel: string;
    parsedAt: string;
    processingDurationMs: number;
    retryCount: number;
    tokenUsage?: {
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
    };
  };
}
