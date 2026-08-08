import { SupabaseClient } from '@supabase/supabase-js';
import { Database, ChatSessionRow, ChatMessageRow } from '@/types/database';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface CreateSessionInput {
  user_id: string;
  session_title?: string;
}

export interface CreateMessageInput {
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  cited_document_ids?: string[] | null;
  retrieval_query_id?: string | null;
  retrieved_document_ids?: string[] | null;
  retrieved_chunk_ids?: string[] | null;
  relationship_ids?: string[] | null;
  timeline_events?: string[] | null;
  confidence_level?: string;
  confidence_score?: number;
  generation_model?: string;
}

export class ChatRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Creates a new chat session.
   */
  async createSession(input: CreateSessionInput): Promise<ChatSessionRow> {
    try {
      const { data, error } = await (this.client.from('chat_sessions') as ReturnType<SupabaseClient<Database>['from']>)
        .insert({
          user_id: input.user_id,
          session_title: input.session_title || 'New Conversation',
        })
        .select()
        .single();

      if (error || !data) {
        throw new DatabaseError(`Failed to create chat session: ${error?.message}`, error);
      }

      return data as ChatSessionRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error creating chat session', err);
    }
  }

  /**
   * Retrieves active chat sessions for an authenticated user.
   */
  async getSessionsByUserId(userId: string): Promise<ChatSessionRow[]> {
    try {
      const { data, error } = await this.client
        .from('chat_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (error) {
        throw new DatabaseError(`Failed to fetch chat sessions: ${error.message}`, error);
      }

      return (data as ChatSessionRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching chat sessions', err);
    }
  }

  /**
   * Appends a new message to a chat session.
   */
  async createMessage(input: CreateMessageInput): Promise<ChatMessageRow> {
    try {
      const { data, error } = await (this.client.from('chat_messages') as ReturnType<SupabaseClient<Database>['from']>)
        .insert(input)
        .select()
        .single();

      if (error || !data) {
        throw new DatabaseError(`Failed to save chat message: ${error?.message}`, error);
      }

      // Update session updated_at timestamp
      await (this.client.from('chat_sessions') as ReturnType<SupabaseClient<Database>['from']>)
        .update({ updated_at: new Date().toISOString() })
        .eq('id', input.session_id);

      return data as ChatMessageRow;
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error saving chat message', err);
    }
  }

  /**
   * Fetches recent messages for a session.
   */
  async getMessagesBySessionId(sessionId: string, limit: number = 20): Promise<ChatMessageRow[]> {
    try {
      const { data, error } = await this.client
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new DatabaseError(`Failed to fetch session messages: ${error.message}`, error);
      }

      return ((data as ChatMessageRow[]) || []).reverse();
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching session messages', err);
    }
  }

  /**
   * Deletes a chat session and all its messages.
   */
  async deleteSession(sessionId: string, userId: string): Promise<void> {
    try {
      const { error } = await this.client
        .from('chat_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', userId);

      if (error) {
        throw new DatabaseError(`Failed to delete chat session: ${error.message}`, error);
      }
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error deleting chat session', err);
    }
  }
}
