-- Enable pgvector extension for vector embeddings
create extension if not exists vector;

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  headline text,
  avatar_url text,
  created_at timestamptz default now()
);

-- 2. DOCUMENTS TABLE
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  file_path text not null,
  file_type text not null,
  original_filename text,
  status text default 'pending' check (status in ('pending', 'parsed', 'categorized', 'embedded', 'failed')),
  extracted_text text,
  extracted_fields jsonb,
  category text check (category in ('Projects', 'Skills', 'Certifications', 'Internships', 'Achievements', 'Academics')),
  category_confidence float,
  event_date date,
  created_at timestamptz default now()
);

-- 3. EMBEDDINGS TABLE
create table if not exists public.embeddings (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade not null,
  chunk_text text not null,
  embedding vector(768),
  created_at timestamptz default now()
);

-- 4. RELATIONSHIPS TABLE
create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  source_document_id uuid references public.documents(id) on delete cascade,
  target_document_id uuid references public.documents(id) on delete cascade,
  relationship_type text not null,
  confidence float,
  explanation text,
  created_at timestamptz default now()
);

-- 5. CHAT SESSIONS TABLE
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz default now()
);

-- 6. CHAT MESSAGES TABLE
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.chat_sessions(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  cited_document_ids uuid[],
  created_at timestamptz default now()
);

-- INDEXES FOR PERFORMANCE
create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_status on public.documents(status);
create index if not exists idx_embeddings_document_id on public.embeddings(document_id);
create index if not exists idx_embeddings_user_id on public.embeddings(user_id);
create index if not exists idx_relationships_user_id on public.relationships(user_id);
create index if not exists idx_relationships_source on public.relationships(source_document_id);
create index if not exists idx_relationships_target on public.relationships(target_document_id);
create index if not exists idx_chat_sessions_user_id on public.chat_sessions(user_id);
create index if not exists idx_chat_messages_session_id on public.chat_messages(session_id);

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.embeddings enable row level security;
alter table public.relationships enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- RLS POLICIES

-- Profiles Policy
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Documents Policy
create policy "Users can perform all operations on own documents"
  on public.documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Embeddings Policy
create policy "Users can perform all operations on own embeddings"
  on public.embeddings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Relationships Policy
create policy "Users can perform all operations on own relationships"
  on public.relationships for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Chat Sessions Policy
create policy "Users can perform all operations on own chat sessions"
  on public.chat_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Chat Messages Policy
create policy "Users can access messages from own chat sessions"
  on public.chat_messages for all
  using (
    exists (
      select 1 from public.chat_sessions
      where chat_sessions.id = chat_messages.session_id
      and chat_sessions.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chat_sessions
      where chat_sessions.id = chat_messages.session_id
      and chat_sessions.user_id = auth.uid()
    )
  );

-- AUTOMATIC PROFILE CREATION TRIGGER
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    avatar_url = excluded.avatar_url;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
