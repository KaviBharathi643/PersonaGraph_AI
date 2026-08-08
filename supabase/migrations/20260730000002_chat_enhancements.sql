-- Migration: Module 9 Chat Sessions and Messages Enhancements

-- 1. EXTEND CHAT SESSIONS TABLE
alter table public.chat_sessions add column if not exists session_title text default 'New Conversation';
alter table public.chat_sessions add column if not exists conversation_summary text;
alter table public.chat_sessions add column if not exists active_topics text[];
alter table public.chat_sessions add column if not exists last_referenced_documents uuid[];
alter table public.chat_sessions add column if not exists updated_at timestamptz default now();

-- 2. EXTEND CHAT MESSAGES TABLE
alter table public.chat_messages add column if not exists retrieval_query_id text;
alter table public.chat_messages add column if not exists retrieved_document_ids uuid[];
alter table public.chat_messages add column if not exists retrieved_chunk_ids text[];
alter table public.chat_messages add column if not exists relationship_ids uuid[];
alter table public.chat_messages add column if not exists timeline_events text[];
alter table public.chat_messages add column if not exists confidence_level text default 'HIGH';
alter table public.chat_messages add column if not exists confidence_score float default 0.90;
alter table public.chat_messages add column if not exists generation_model text default 'gemini-1.5-pro';

-- Performance Indexes
create index if not exists idx_chat_messages_session_id on public.chat_messages(session_id);
create index if not exists idx_chat_sessions_user_id on public.chat_sessions(user_id);
