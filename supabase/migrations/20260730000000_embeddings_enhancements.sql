-- Migration: Module 5 Vector Embedding Extensions, HNSW Index, and Match Function

-- 1. EXTEND EMBEDDINGS TABLE SCHEMA
alter table public.embeddings add column if not exists chunk_index int default 0;
alter table public.embeddings add column if not exists chunk_hash text;
alter table public.embeddings add column if not exists chunk_summary text;
alter table public.embeddings add column if not exists source_section text;
alter table public.embeddings add column if not exists start_offset int;
alter table public.embeddings add column if not exists end_offset int;
alter table public.embeddings add column if not exists category text;
alter table public.embeddings add column if not exists entity_ids text[];
alter table public.embeddings add column if not exists normalized_entities text[];
alter table public.embeddings add column if not exists document_title text;
alter table public.embeddings add column if not exists document_type text;
alter table public.embeddings add column if not exists provider_name text default 'Google Gemini';
alter table public.embeddings add column if not exists generated_by_ai boolean default true;
alter table public.embeddings add column if not exists batch_id text;
alter table public.embeddings add column if not exists embedding_model text default 'text-embedding-004';
alter table public.embeddings add column if not exists embedding_dimension int default 768;
alter table public.embeddings add column if not exists embedding_version text default '1.0.0';
alter table public.embeddings add column if not exists chunk_schema_version text default '1.0.0';
alter table public.embeddings add column if not exists token_count int default 0;

-- Indexes for performance
create index if not exists idx_embeddings_chunk_hash on public.embeddings(chunk_hash);
create index if not exists idx_embeddings_category on public.embeddings(category);
create index if not exists idx_embeddings_batch_id on public.embeddings(batch_id);

-- 2. HNSW VECTOR INDEX
-- HNSW (Hierarchical Navigable Small World) index chosen for fast vector cosine similarity search scaling to millions of embeddings.
create index if not exists idx_embeddings_vector_hnsw 
  on public.embeddings using hnsw (embedding vector_cosine_ops);

-- 3. MATCH EMBEDDINGS RPC SIMILARITY SEARCH FUNCTION
create or replace function public.match_embeddings(
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  p_user_id uuid,
  filter_category text default null
)
returns table (
  id uuid,
  document_id uuid,
  user_id uuid,
  chunk_index int,
  chunk_text text,
  chunk_summary text,
  source_section text,
  category text,
  entity_ids text[],
  normalized_entities text[],
  document_title text,
  document_type text,
  similarity float
)
language plpgsql
security definer
as $$
begin
  return query
  select
    e.id,
    e.document_id,
    e.user_id,
    e.chunk_index,
    e.chunk_text,
    e.chunk_summary,
    e.source_section,
    e.category,
    e.entity_ids,
    e.normalized_entities,
    e.document_title,
    e.document_type,
    (1 - (e.embedding <=> query_embedding))::float as similarity
  from public.embeddings e
  where e.user_id = p_user_id
    and (filter_category is null or e.category = filter_category)
    and (1 - (e.embedding <=> query_embedding)) >= match_threshold
  order by e.embedding <=> query_embedding
  limit match_count;
end;
$$;
