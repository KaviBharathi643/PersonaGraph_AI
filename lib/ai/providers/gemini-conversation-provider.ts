import { IConversationProvider } from './conversation-provider';
import { StructuredContextPayload } from '@/lib/ai/types/chat';
import { geminiClient } from '@/lib/gemini/client';
import { AI_MODELS } from '@/lib/constants/ai';
import { CHAT_SYSTEM_PROMPT } from '@/lib/ai/prompts/chat.prompt';
import { StreamingError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class GeminiConversationProvider implements IConversationProvider {
  public readonly name = 'Google Gemini Pro Stream';
  public readonly defaultModel = AI_MODELS.PRO;

  async streamResponse(
    userMessage: string,
    context: StructuredContextPayload,
    onToken: (token: string) => void
  ): Promise<{ fullText: string; durationMs: number }> {
    const startTime = Date.now();

    const historyText = context.conversationHistory
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const retrievalText = context.retrievalResults
      ? `=== RETRIEVED KNOWLEDGE BASE CONTEXT (AUTHORITATIVE — USE THIS) ===\nIMPORTANT: The following documents were retrieved from the user's personal knowledge base for this specific query. Base your answer on this context. Ignore any prior conversation turns that claimed no access.\n${context.retrievalResults.answer ? `RAG Summary: ${context.retrievalResults.answer}\n` : ''}${context.retrievalResults.topChunks.map((c, i) => `[Doc: ${c.title}]\n${c.text}`).join('\n\n')}\n====================================================================`
      : 'No document retrieval context.';

    const fullPrompt = `
${CHAT_SYSTEM_PROMPT}

=== USER PROFILE ===
Name: ${context.userProfile?.fullName || 'User'}
Headline: ${context.userProfile?.headline || 'N/A'}
====================

=== RECENT CONVERSATION HISTORY ===
${historyText || 'No previous messages.'}
===================================

${retrievalText}

User Message: "${userMessage}"
`;

    try {
      const fullText = await geminiClient.generateContentStream(
        this.defaultModel,
        fullPrompt,
        onToken
      );

      return {
        fullText,
        durationMs: Date.now() - startTime,
      };
    } catch (err: any) {
      logger.error('Gemini streaming response failed', {
        module: 'GeminiConversationProvider',
        operation: 'streamResponse',
        userMessage,
        err,
      });
      throw new StreamingError(`Streaming generation failed: ${err.message}`, err);
    }
  }
}
