import { ChatMessageRow, ChatSessionRow, DocumentCategory } from '@/types/database';
import { ConversationStrategyType, ChatConfidenceType } from '@/lib/constants/chat';
import { CitedDocumentSummary } from './retrieval';

export interface ConversationPlan {
  strategy: ConversationStrategyType;
  retrievalDepth: number;
  requiresHistory: boolean;
  maxTokens: number;
  responseStyle: 'concise' | 'detailed' | 'bulleted';
}

export interface StructuredContextPayload {
  userProfile?: { fullName?: string; title?: string; headline?: string };
  conversationHistory: { role: 'user' | 'assistant'; content: string }[];
  retrievalResults?: {
    query: string;
    answer?: string;
    citations: CitedDocumentSummary[];
    topChunks: { title: string; text: string }[];
  };
  timelineSummary?: string;
  relationshipSummary?: string;
}

export interface ConversationConfidence {
  level: ChatConfidenceType;
  score: number; // 0.0 to 1.0
  reasoning: string;
}

export interface ConversationProvenance {
  conversationId: string;
  messageId: string;
  retrievalQueryId?: string;
  retrievedDocumentIds: string[];
  retrievedChunkIds: string[];
  citedDocumentIds: string[];
  timelineEvents: string[];
  relationshipIds: string[];
  generationModel: string;
  generatedAt: string;
}

export interface StreamTokenEvent {
  type: 'token' | 'citations' | 'confidence' | 'provenance' | 'done' | 'error';
  content?: string;
  citations?: CitedDocumentSummary[];
  confidence?: ConversationConfidence;
  provenance?: ConversationProvenance;
  error?: string;
}
