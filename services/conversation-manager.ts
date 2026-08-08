import { ChatRepository } from '@/repositories/chat.repository';
import { ChatSessionRow, ChatMessageRow } from '@/types/database';
import { SessionError } from '@/lib/errors/errors';

export class ConversationManager {
  constructor(private readonly chatRepo: ChatRepository) {}

  async getOrCreateSession(userId: string, sessionId?: string): Promise<ChatSessionRow> {
    if (sessionId) {
      const sessions = await this.chatRepo.getSessionsByUserId(userId);
      const found = sessions.find((s) => s.id === sessionId);
      if (found) return found;
    }

    return await this.chatRepo.createSession({ user_id: userId, session_title: 'New Conversation' });
  }

  async getRecentHistory(sessionId: string, limit: number = 10): Promise<ChatMessageRow[]> {
    return await this.chatRepo.getMessagesBySessionId(sessionId, limit);
  }

  async saveMessage(input: Parameters<ChatRepository['createMessage']>[0]): Promise<ChatMessageRow> {
    return await this.chatRepo.createMessage(input);
  }
}
