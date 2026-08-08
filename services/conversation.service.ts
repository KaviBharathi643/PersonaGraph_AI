import { ConversationManager } from './conversation-manager';
import { ConversationPlanner } from './conversation-planner';
import { ContextBuilder } from './context-builder';
import { RetrievalService } from './retrieval.service';
import { GeminiConversationProvider } from '@/lib/ai/providers/gemini-conversation-provider';
import { StreamTokenEvent, ConversationConfidence, ConversationProvenance } from '@/lib/ai/types/chat';
import { CHAT_CONFIDENCE } from '@/lib/constants/chat';
import { logger } from '@/lib/logger/logger';

export class ConversationService {
  constructor(
    private readonly manager: ConversationManager,
    private readonly planner: ConversationPlanner,
    private readonly contextBuilder: ContextBuilder,
    private readonly retrievalService: RetrievalService,
    private readonly conversationProvider: GeminiConversationProvider
  ) {}

  /**
   * Main Conversational Streaming Orchestration Pipeline.
   */
  async processMessageStream(
    userId: string,
    messageText: string,
    sessionId?: string,
    onEvent?: (event: StreamTokenEvent) => void
  ): Promise<{ sessionId: string; fullText: string }> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // 1. Get or create chat session
    const session = await this.manager.getOrCreateSession(userId, sessionId);

    // 2. Save User Message to DB
    await this.manager.saveMessage({
      session_id: session.id,
      role: 'user',
      content: messageText,
    });

    // 3. Planning Phase
    const plan = this.planner.plan(messageText);

    logger.info('Executing Conversational Intelligence pipeline', {
      module: 'ConversationService',
      operation: 'processMessageStream',
      requestId,
      userId,
      sessionId: session.id,
      strategy: plan.strategy,
    });

    // 4. Retrieval Phase (Reusing Module 8 RetrievalService)
    let retrievalPayload;
    if (plan.strategy !== 'GENERAL_REDIRECT') {
      try {
        retrievalPayload = await this.retrievalService.search(userId, messageText);
        if (onEvent && retrievalPayload.citations.length > 0) {
          onEvent({
            type: 'citations',
            citations: retrievalPayload.citations,
          });
        }
      } catch (err) {
        logger.warn('Module 8 retrieval search failed during conversation. Proceeding with history context only.', {
          module: 'ConversationService',
          operation: 'processMessageStream',
          err,
        });
      }
    }

    // 5. Context Assembly Phase
    const recentHistory = await this.manager.getRecentHistory(session.id, 6);
    const structuredContext = await this.contextBuilder.buildContext(userId, recentHistory, retrievalPayload);

    // 6. Gemini Pro Streaming Generation Phase
    let fullText = '';
    const { durationMs } = await this.conversationProvider.streamResponse(
      messageText,
      structuredContext,
      (token) => {
        fullText += token;
        if (onEvent) {
          onEvent({ type: 'token', content: token });
        }
      }
    );

    // 7. Evaluate Response Confidence & Build Provenance
    const confidence: ConversationConfidence = retrievalPayload
      ? {
          level: retrievalPayload.confidence.level as any,
          score: retrievalPayload.confidence.score,
          reasoning: retrievalPayload.confidence.reasoning,
        }
      : {
          level: CHAT_CONFIDENCE.HIGH,
          score: 0.95,
          reasoning: 'Direct conversational response.',
        };

    const provenance: ConversationProvenance = {
      conversationId: session.id,
      messageId: `msg_${crypto.randomUUID()}`,
      retrievalQueryId: retrievalPayload?.provenance.queryId,
      retrievedDocumentIds: retrievalPayload?.provenance.retrievedDocumentIds || [],
      retrievedChunkIds: retrievalPayload?.provenance.retrievedChunkIds || [],
      citedDocumentIds: retrievalPayload?.citations.map((c) => c.documentId) || [],
      timelineEvents: retrievalPayload?.provenance.retrievedTimelineEvents || [],
      relationshipIds: retrievalPayload?.provenance.retrievedRelationshipIds || [],
      generationModel: this.conversationProvider.defaultModel,
      generatedAt: new Date().toISOString(),
    };

    if (onEvent) {
      onEvent({ type: 'confidence', confidence });
      onEvent({ type: 'provenance', provenance });
      onEvent({ type: 'done' });
    }

    // 8. Save Assistant Message to DB
    await this.manager.saveMessage({
      session_id: session.id,
      role: 'assistant',
      content: fullText,
      cited_document_ids: provenance.citedDocumentIds,
      retrieval_query_id: provenance.retrievalQueryId,
      retrieved_document_ids: provenance.retrievedDocumentIds,
      retrieved_chunk_ids: provenance.retrievedChunkIds,
      relationship_ids: provenance.relationshipIds,
      timeline_events: provenance.timelineEvents,
      confidence_level: confidence.level,
      confidence_score: confidence.score,
      generation_model: provenance.generationModel,
    });

    // 9. Reserved Boundary Dispatcher for Module 10 Career Coach Engine
    this.dispatchToCareerCoachPlaceholder(userId, session.id);

    return {
      sessionId: session.id,
      fullText,
    };
  }

  /**
   * Reserved Architectural Extension Point for Module 10 Career Coach Engine Dispatcher.
   */
  private dispatchToCareerCoachPlaceholder(userId: string, sessionId: string): void {
    logger.debug('Reserved Module 10 Career Coach boundary triggered', {
      module: 'ConversationService',
      operation: 'dispatchToCareerCoachPlaceholder',
      userId,
      sessionId,
    });
  }
}
