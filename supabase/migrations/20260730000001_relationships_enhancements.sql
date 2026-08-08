-- Migration: Module 6 Relationships Enhancements and Unique Directed Edge Index

-- 1. EXTEND RELATIONSHIPS TABLE SCHEMA
alter table public.relationships add column if not exists supporting_entities text[];
alter table public.relationships add column if not exists supporting_chunks text[];
alter table public.relationships add column if not exists supporting_documents uuid[];
alter table public.relationships add column if not exists reasoning_model text default 'gemini-1.5-pro';
alter table public.relationships add column if not exists relationship_version text default '1.0.0';
alter table public.relationships add column if not exists relationship_schema_version text default '1.0.0';
alter table public.relationships add column if not exists created_by_ai boolean default true;

-- 2. UNIQUE DIRECTED EDGE INDEX TO PREVENT DUPLICATE EDGES
create unique index if not exists idx_relationships_unique_edge
  on public.relationships(user_id, source_document_id, target_document_id, relationship_type);

-- Performance Indexes
create index if not exists idx_relationships_source on public.relationships(source_document_id);
create index if not exists idx_relationships_target on public.relationships(target_document_id);
create index if not exists idx_relationships_user_id on public.relationships(user_id);
create index if not exists idx_relationships_type on public.relationships(relationship_type);
