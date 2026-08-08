'use server';

import { getServerContainer } from '@/services/container';
import { ChatSessionRow, ChatMessageRow } from '@/types/database';
import { revalidatePath } from 'next/cache';

export interface ChatActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export async function createSessionAction(title?: string): Promise<ChatActionResult<ChatSessionRow>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const chatRepo = container.getChatRepository();
    const session = await chatRepo.createSession({ user_id: user.id, session_title: title });

    return { success: true, data: session };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to create session';
    return { success: false, error: errorMessage };
  }
}

export async function getSessionsAction(): Promise<ChatActionResult<ChatSessionRow[]>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const chatRepo = container.getChatRepository();
    const sessions = await chatRepo.getSessionsByUserId(user.id);

    return { success: true, data: sessions };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch sessions';
    return { success: false, error: errorMessage };
  }
}

export async function getMessagesAction(sessionId: string): Promise<ChatActionResult<ChatMessageRow[]>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const chatRepo = container.getChatRepository();
    const messages = await chatRepo.getMessagesBySessionId(sessionId, 50);

    return { success: true, data: messages };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch messages';
    return { success: false, error: errorMessage };
  }
}

export async function deleteSessionAction(sessionId: string): Promise<ChatActionResult> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const chatRepo = container.getChatRepository();
    await chatRepo.deleteSession(sessionId, user.id);

    return { success: true, message: 'Session deleted.' };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to delete session';
    return { success: false, error: errorMessage };
  }
}
