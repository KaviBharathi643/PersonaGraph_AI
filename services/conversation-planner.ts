import { CONVERSATION_STRATEGIES, ConversationStrategyType } from '@/lib/constants/chat';
import { ConversationPlan } from '@/lib/ai/types/chat';

export class ConversationPlanner {
  public plan(message: string): ConversationPlan {
    const q = message.trim().toLowerCase();

    // General trivia / non-career queries
    const isGeneralTrivia =
      /^(who|what|where|when|why|how)\s+(is|are|was|were)\s+(the|a|an)\s+(capital|weather|president|winner|population|price|formula)/i.test(
        q
      );

    if (isGeneralTrivia) {
      return {
        strategy: CONVERSATION_STRATEGIES.GENERAL_REDIRECT,
        retrievalDepth: 0,
        requiresHistory: false,
        maxTokens: 150,
        responseStyle: 'concise',
      };
    }

    // Timeline queries
    if (/timeline|chronolog|career path|year \d{4}|progression|history|over time/i.test(q)) {
      return {
        strategy: CONVERSATION_STRATEGIES.TIMELINE_QA,
        retrievalDepth: 5,
        requiresHistory: true,
        maxTokens: 400,
        responseStyle: 'detailed',
      };
    }

    // Relationship graph queries
    if (/relationship|connect|link|relate|depend|lead to|enable/i.test(q)) {
      return {
        strategy: CONVERSATION_STRATEGIES.RELATIONSHIP_QA,
        retrievalDepth: 6,
        requiresHistory: true,
        maxTokens: 400,
        responseStyle: 'detailed',
      };
    }

    // Profile summary queries
    if (/who am i|my profile|headline|summary about me|my background/i.test(q)) {
      return {
        strategy: CONVERSATION_STRATEGIES.PROFILE_QA,
        retrievalDepth: 4,
        requiresHistory: true,
        maxTokens: 300,
        responseStyle: 'concise',
      };
    }

    // Default Document & Knowledge QA
    return {
      strategy: CONVERSATION_STRATEGIES.DOCUMENT_QA,
      retrievalDepth: 5,
      requiresHistory: true,
      maxTokens: 400,
      responseStyle: 'detailed',
    };
  }
}
