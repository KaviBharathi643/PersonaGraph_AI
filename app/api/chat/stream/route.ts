import { NextRequest } from 'next/server';
import { getServerContainer } from '@/services/container';
import { StreamTokenEvent } from '@/lib/ai/types/chat';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { message, sessionId } = await req.json();

    if (!message || typeof message !== 'string' || !message.trim()) {
      return new Response(JSON.stringify({ error: 'Message text is required.' }), { status: 400 });
    }

    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return new Response(JSON.stringify({ error: 'Authentication required.' }), { status: 401 });
    }

    const conversationService = container.getConversationService();

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        const sendEvent = (data: StreamTokenEvent) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        try {
          await conversationService.processMessageStream(
            user.id,
            message.trim(),
            sessionId,
            sendEvent
          );
        } catch (err: any) {
          sendEvent({ type: 'error', error: err.message || 'Stream generation failed.' });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Internal streaming error.' }), {
      status: 500,
    });
  }
}
