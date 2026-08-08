'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Sparkles, RefreshCw, ChevronDown, Info, FileText, CheckCircle2, ShieldAlert, Minimize2, Maximize2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChatMessageRow, ChatSessionRow } from '@/types/database';
import { StreamTokenEvent, ConversationConfidence, ConversationProvenance } from '@/lib/ai/types/chat';
import { CitedDocumentSummary } from '@/lib/ai/types/retrieval';
import { getSessionsAction, getMessagesAction, createSessionAction, deleteSessionAction } from '@/actions/chat.actions';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';

export const ChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isMinimized, setIsMinimized] = React.useState(false);
  const [sessions, setSessions] = React.useState<ChatSessionRow[]>([]);
  const [activeSession, setActiveSession] = React.useState<ChatSessionRow | null>(null);
  const [messages, setMessages] = React.useState<ChatMessageRow[]>([]);
  const [inputMessage, setInputMessage] = React.useState('');
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [streamingText, setStreamingText] = React.useState('');
  const [activeCitations, setActiveCitations] = React.useState<CitedDocumentSummary[]>([]);
  const [activeConfidence, setActiveConfidence] = React.useState<ConversationConfidence | null>(null);
  const [activeProvenance, setActiveProvenance] = React.useState<ConversationProvenance | null>(null);
  const [showProvenanceModal, setShowProvenanceModal] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, streamingText]);

  const loadSessions = React.useCallback(async () => {
    const res = await getSessionsAction();
    if (res.success && res.data) {
      setSessions(res.data);
      if (res.data.length > 0 && !activeSession) {
        setActiveSession(res.data[0]);
        loadMessages(res.data[0].id);
      }
    }
  }, [activeSession]);

  const loadMessages = async (sessionId: string) => {
    const res = await getMessagesAction(sessionId);
    if (res.success && res.data) {
      setMessages(res.data);
    }
  };

  React.useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen, loadSessions]);

  const handleNewSession = async () => {
    const res = await createSessionAction('New Conversation');
    if (res.success && res.data) {
      setActiveSession(res.data);
      setMessages([]);
      loadSessions();
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text || isStreaming) return;

    setInputMessage('');
    setIsStreaming(true);
    setStreamingText('');
    setActiveCitations([]);
    setActiveConfidence(null);
    setActiveProvenance(null);

    // Optimistically add user message
    const tempUserMsg: ChatMessageRow = {
      id: `temp_${Date.now()}`,
      session_id: activeSession?.id || '',
      role: 'user',
      content: text,
      cited_document_ids: null,
      retrieval_query_id: null,
      retrieved_document_ids: null,
      retrieved_chunk_ids: null,
      relationship_ids: null,
      timeline_events: null,
      confidence_level: 'HIGH',
      confidence_score: 0.95,
      generation_model: 'gemini-flash-latest',
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          sessionId: activeSession?.id,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok || !response.body) {
        throw new Error(`Streaming connection failed (HTTP ${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        const lines = chunkText.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event: StreamTokenEvent = JSON.parse(line.slice(6));
              if (event.type === 'token' && event.content) {
                accumulatedText += event.content;
                setStreamingText(accumulatedText);
              } else if (event.type === 'citations' && event.citations) {
                setActiveCitations(event.citations);
              } else if (event.type === 'confidence' && event.confidence) {
                setActiveConfidence(event.confidence);
              } else if (event.type === 'provenance' && event.provenance) {
                setActiveProvenance(event.provenance);
              } else if (event.type === 'error' && event.error) {
                streamError = event.error;
                break;
              }
            } catch {
              // ignore JSON parse errors
            }
          }
        }

        if (streamError) {
          throw new Error(streamError);
        }
      }

      if (activeSession) await loadMessages(activeSession.id);
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === 'AbortError';
      const errorMessage = isTimeout
        ? 'Request timed out after 60 seconds. Please try again.'
        : err.message || 'Failed to stream response.';

      toast({
        type: 'error',
        title: 'Chat Error',
        message: errorMessage,
      });

      // Append assistant error message bubble so user gets feedback
      const errorAssistantMsg: ChatMessageRow = {
        id: `err_${Date.now()}`,
        session_id: activeSession?.id || '',
        role: 'assistant',
        content: `⚠️ Error: ${errorMessage}`,
        cited_document_ids: null,
        retrieval_query_id: null,
        retrieved_document_ids: null,
        retrieved_chunk_ids: null,
        relationship_ids: null,
        timeline_events: null,
        confidence_level: 'LOW',
        confidence_score: 0,
        generation_model: 'gemini-flash-latest',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorAssistantMsg]);
    } finally {
      clearTimeout(timeoutId);
      setIsStreaming(false);
      setStreamingText('');
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-4 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white shadow-2xl shadow-brand-500/40 flex items-center gap-2 transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-5 h-5 text-cyan-300 animate-pulse" />
          <span className="font-bold text-xs pr-1">PersonaGraph Assistant</span>
        </button>
      </div>

      {/* Floating Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={cn(
              'fixed right-6 z-50 bg-surface/95 border border-surface-border rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col transition-all duration-200 overflow-hidden',
              isMinimized ? 'bottom-20 w-80 h-14' : 'bottom-20 w-96 sm:w-[420px] h-[580px]'
            )}
          >
            {/* Header Toolbar */}
            <div className="p-3.5 bg-surface-hover/80 border-b border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-foreground">AI Career Intelligence Chat</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleNewSession}
                  className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-surface transition-colors"
                  title="New Session"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-surface transition-colors"
                >
                  {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-surface transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                  {messages.length === 0 && !streamingText && (
                    <div className="py-12 text-center text-gray-400 space-y-2">
                      <Sparkles className="w-8 h-8 text-brand-400 opacity-50 mx-auto" />
                      <p className="font-semibold text-foreground">Ask PersonaGraph AI Assistant</p>
                      <p className="text-[11px] max-w-xs mx-auto">
                        Ask about your skills, project experiences, career timeline, or document relationships.
                      </p>
                    </div>
                  )}

                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex flex-col max-w-[85%] space-y-1',
                        msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                      )}
                    >
                      <div
                        className={cn(
                          'p-3 rounded-2xl leading-relaxed',
                          msg.role === 'user'
                            ? 'bg-brand-500 text-white rounded-br-none'
                            : 'bg-surface-hover border border-surface-border text-foreground rounded-bl-none'
                        )}
                      >
                        {msg.content}
                      </div>

                      {msg.confidence_level && msg.role === 'assistant' && (
                        <div className="flex items-center gap-1 text-[10px] font-mono text-green-400 px-1">
                          <CheckCircle2 className="w-3 h-3" /> Confidence: {msg.confidence_level}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Real-time Streaming Message Bubble */}
                  {streamingText && (
                    <div className="mr-auto max-w-[85%] space-y-1">
                      <div className="p-3 rounded-2xl bg-surface-hover border border-surface-border text-foreground rounded-bl-none leading-relaxed">
                        {streamingText}
                        <span className="inline-block w-1.5 h-3 bg-brand-400 animate-pulse ml-1" />
                      </div>

                      {activeConfidence && (
                        <div className="flex items-center gap-1 text-[10px] font-mono text-green-400 px-1">
                          <CheckCircle2 className="w-3 h-3" /> Confidence: {activeConfidence.level}
                        </div>
                      )}
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input Controls Form */}
                <form onSubmit={handleSend} className="p-3 border-t border-surface-border bg-surface-hover/40 flex items-center gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask about your career graph..."
                    className="flex-1 bg-surface text-foreground text-xs rounded-xl px-3.5 py-2.5 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!inputMessage.trim() || isStreaming}
                    className="rounded-xl px-3"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
