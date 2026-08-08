import { AIResponsePayload } from '@/lib/ai/types/ai-response';

export interface IAIProvider {
  name: string;
  defaultModel: string;

  generateStructuredData(
    prompt: string,
    fileBuffer?: Buffer,
    mimeType?: string,
    model?: string,
    timeoutMs?: number
  ): Promise<AIResponsePayload>;
}
