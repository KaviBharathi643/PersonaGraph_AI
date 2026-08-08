import { ProfileRepository } from '@/repositories/profile.repository';
import { SearchResultPayload } from '@/lib/ai/types/retrieval';
import { ChatMessageRow } from '@/types/database';
import { StructuredContextPayload } from '@/lib/ai/types/chat';

export class ContextBuilder {
  constructor(private readonly profileRepo: ProfileRepository) {}

  public async buildContext(
    userId: string,
    historyMessages: ChatMessageRow[],
    retrievalResult?: SearchResultPayload
  ): Promise<StructuredContextPayload> {
    // 1. Fetch user profile
    let userProfile;
    try {
      const profile = await this.profileRepo.getById(userId);
      if (profile) {
        userProfile = {
          fullName: profile.full_name || undefined,
          headline: profile.headline || undefined,
        };
      }
    } catch (e) {
      // ignore profile load error fallback
    }

    // 2. Format & sanitize conversation history
    const REFUSAL_PATTERNS = [
      'i currently do not have access',
      'i do not have access',
      'i don\'t have access',
      'no document context available',
      'please upload the document',
      'i cannot find any',
      'not present in the context',
      'i don\'t have any information about',
    ];

    const conversationHistory = historyMessages
      .map((m) => ({
        role: m.role,
        content: m.content,
      }))
      .filter((m) => {
        if (m.role !== 'assistant') return true;
        const lower = m.content.toLowerCase();
        return !REFUSAL_PATTERNS.some((pattern) => lower.includes(pattern));
      });

    // 3. Format retrieval results
    let retrievalResults;
    if (retrievalResult) {
      retrievalResults = {
        query: retrievalResult.query,
        answer: retrievalResult.answer,
        citations: retrievalResult.citations,
        topChunks: retrievalResult.results.slice(0, 5).map((r) => {
          const docFields = r.document.extracted_fields
            ? (typeof r.document.extracted_fields === 'string'
                ? r.document.extracted_fields
                : JSON.stringify(r.document.extracted_fields))
            : '';
          const bodyText = r.chunkText || r.document.extracted_text || docFields;
          return {
            title: r.document.original_filename || 'Untitled Document',
            text: `Filename: ${r.document.original_filename || 'Untitled'}\nCategory: ${r.document.category || 'Uncategorized'}\nContent:\n${bodyText}\nExtracted Metadata: ${docFields}`,
          };
        }),
      };
    }

    return {
      userProfile,
      conversationHistory,
      retrievalResults,
    };
  }
}
