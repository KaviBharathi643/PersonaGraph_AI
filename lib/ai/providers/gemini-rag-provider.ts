import { IRAGProvider, RAGSynthesisInput, RAGSynthesisOutput } from './rag-provider';
import { geminiClient } from '@/lib/gemini/client';
import { AI_MODELS } from '@/lib/constants/ai';
import { RAG_PROMPT_TEMPLATE } from '@/lib/ai/prompts/rag.prompt';
import { RAGSynthesisError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export class GeminiRAGProvider implements IRAGProvider {
  public readonly name = 'Google Gemini Pro RAG';
  public readonly defaultModel = AI_MODELS.PRO;

  async synthesizeAnswer(input: RAGSynthesisInput): Promise<RAGSynthesisOutput> {
    const startTime = Date.now();

    const contextText = input.contextChunks
      .map((c, i) => `[Chunk ${i + 1} | Document ID: "${c.documentId}" | Title: "${c.title}"]\n${c.text}\n---`)
      .join('\n');

    const prompt = `
${RAG_PROMPT_TEMPLATE}

=== USER QUERY ===
"${input.query}"
=================

=== DOCUMENT CONTEXT CHUNKS ===
${contextText}
===============================
`;

    try {
      const result = await geminiClient.generateContent(
        this.defaultModel,
        prompt,
        undefined,
        undefined,
        30000 // 30s timeout
      );

      const durationMs = Date.now() - startTime;
      const cleanText = result.text
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let answer = 'No matching details found in your documents.';
      let citedDocumentIds: string[] = [];

      try {
        const json = JSON.parse(cleanText);
        answer = json.answer || answer;
        citedDocumentIds = Array.isArray(json.citedDocumentIds) ? json.citedDocumentIds : [];
      } catch (parseErr) {
        logger.warn('Failed to parse RAG synthesis JSON. Falling back to text output.', {
          module: 'GeminiRAGProvider',
          operation: 'synthesizeAnswer',
          textSnippet: result.text.slice(0, 150),
        });
        answer = result.text;
      }

      return {
        answer,
        citedDocumentIds,
        durationMs,
      };
    } catch (err: any) {
      logger.error('Gemini RAG synthesis failed', {
        module: 'GeminiRAGProvider',
        operation: 'synthesizeAnswer',
        query: input.query,
        err,
      });
      throw new RAGSynthesisError(`RAG synthesis failed: ${err.message}`, err);
    }
  }
}
