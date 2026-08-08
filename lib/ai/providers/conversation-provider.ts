import { StructuredContextPayload } from '@/lib/ai/types/chat';

export interface IConversationProvider {
  name: string;
  defaultModel: string;

  streamResponse(
    userMessage: string,
    context: StructuredContextPayload,
    onToken: (token: string) => void
  ): Promise<{ fullText: string; durationMs: number }>;
}
