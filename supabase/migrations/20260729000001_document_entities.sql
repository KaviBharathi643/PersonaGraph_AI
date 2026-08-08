-- Migration: Add document_entities and category_history tables for Module 4

-- 1. DOCUMENT_ENTITIES TABLE
create table if not exists public.document_entities (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  entity_type text not null,
  entity_name text not null,
  normalized_name text not null,
  confidence float default 1.0,
  source_span text,
  extraction_method text default 'AI',
  created_by_ai boolean default true,
  created_at timestamptz default now()
);

-- Unique constraint to prevent duplicate entity entries for the same document
create unique index if not exists idx_document_entities_unique 
  on public.document_entities(document_id, entity_type, normalized_name);

create index if not exists idx_document_entities_document_id on public.document_entities(document_id);
create index if not exists idx_document_entities_user_id on public.document_entities(user_id);
create index if not exists idx_document_entities_type on public.document_entities(entity_type);
create index if not exists idx_document_entities_normalized on public.document_entities(normalized_name);

-- RLS for document_entities
alter table public.document_entities enable row level security;

create policy "Users can read own document entities"
  on public.document_entities for select
  using (auth.uid() = user_id);

create policy "Users can insert own document entities"
  on public.document_entities for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own document entities"
  on public.document_entities for delete
  using (auth.uid() = user_id);


-- 2. CATEGORY_HISTORY TABLE
create table if not exists public.category_history (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  old_category text,
  new_category text not null,
  changed_by text default 'USER',
  changed_at timestamptz default now(),
  reason text
);

create index if not exists idx_category_history_document_id on public.category_history(document_id);
create index if not exists idx_category_history_user_id on public.category_history(user_id);

-- RLS for category_history
alter table public.category_history enable row level security;

create policy "Users can read own category history"
  on public.category_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own category history"
  on public.category_history for insert
  with check (auth.uid() = user_id);
