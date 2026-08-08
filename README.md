# PersonaGraph AI

**An AI-powered Digital Identity System** — turns a person's scattered certificates, resumes, project reports, internship letters, and portfolios into a structured, searchable, connected knowledge graph of their professional journey.

This repo is a **build kit for Cursor**, not the app itself. It contains 10 sequential module prompts. Feed them to Cursor **one at a time, in order** — each module assumes the previous ones are done and wired in. Do not skip ahead; do not run two modules in parallel. This is what keeps the system a real pipeline instead of 10 disconnected features glued together at the end.

## Stack (locked in based on your answers)

- **Frontend**: Next.js 14 (App Router, Server Components + Server Actions), TypeScript, Tailwind CSS, Framer Motion for animation
- **Auth + DB + Storage**: Supabase (Postgres, Row Level Security, Auth, Storage buckets)
- **Vector search**: Supabase `pgvector` extension (Postgres-native — no separate vector DB service, one less thing to operate/pay for)
- **AI**: Google Gemini, used in a **hybrid** role across the pipeline:
  - `gemini-1.5-flash` (or latest flash multimodal) for OCR/parsing of certificate & resume images/PDFs, and for categorization — cheap, fast, high volume
  - `gemini-1.5-pro` (or latest pro) reserved for the relationship-engine reasoning and chatbot answer generation — higher quality reasoning, lower volume
  - `text-embedding-004` (Gemini embeddings) for all vector embeddings feeding pgvector
- **Client-side image compression**: `browser-image-compression` (or canvas-based custom util) — every image is compressed to <300KB before it ever reaches Supabase Storage

## How the pipeline actually connects (read this before starting)

```
Upload (M2)
   → Raw file in Storage + row in `documents` table (status: pending)
   → Parsing worker (M3) picks up pending docs → Gemini multimodal extracts structured text/fields
   → Categorization (M4) classifies extracted content → category + confidence written to `documents`
   → Embedding (M5) chunks + embeds extracted text → stored in `embeddings` (pgvector) linked to `documents`
   → Relationship Engine (M6) reads categorized docs + embeddings → infers edges → `relationships` graph table
   → Timeline (M7) queries `documents` + `relationships` by date → renders journey
   → Smart Retrieval (M8) takes NL query → embeds it → pgvector similarity search → Gemini composes answer with citations to source documents
   → Chatbot (M9) wraps M8's retrieval as a conversational interface with memory of the session
   → Dashboard (M10) ties every module into one branded, animated, deployable product
```

Every module writes to shared Postgres tables. Nothing lives in module-local state that the next module can't see. This is the "pipeline not disconnected modules" requirement from the brief, enforced structurally.

## Files in this kit

| File | Module | What Cursor builds |
|---|---|---|
| `modules/00_ARCHITECTURE.md` | — | Full schema, folder structure, RLS policies — give this to Cursor FIRST as project context, even before Module 1 |
| `modules/01_foundation_auth.md` | 1 | Next.js scaffold, animated login/signup, Supabase auth, protected routing |
| `modules/02_ingestion_storage.md` | 2 | Upload UI, client-side compression, Storage buckets, `documents` table |
| `modules/03_ai_parsing.md` | 3 | Gemini multimodal parsing/OCR pipeline |
| `modules/04_categorization.md` | 4 | Auto-classification into the 6 required categories |
| `modules/05_embeddings_vectorstore.md` | 5 | Chunking + Gemini embeddings + pgvector |
| `modules/06_relationship_engine.md` | 6 | Knowledge graph: Cert→Skill→Project→Internship→Career |
| `modules/07_timeline.md` | 7 | Animated digital journey timeline |
| `modules/08_smart_retrieval_rag.md` | 8 | Natural-language semantic search (RAG) |
| `modules/09_ai_chatbot.md` | 9 | Context-aware chatbot over the user's own data |
| `modules/10_dashboard_polish_deploy.md` | 10 | Unified dashboard, animation pass, security hardening, deployment |

## Before you start

1. **Rotate your Gemini API key.** The one shared in this conversation should be treated as burned — generate a fresh one in Google AI Studio and never paste it in chat/commit it again.
2. Create `.env.local` (see `.env.example`) — never hardcode keys in source, Cursor will be instructed to always read from `process.env`.
3. In Supabase: enable the `pgvector` extension and enable Row Level Security on every table from the start — Module 00 gives Cursor the exact SQL.
4. Feed `00_ARCHITECTURE.md` to Cursor as the first message in a fresh project so every subsequent module prompt shares the same schema/context. Then proceed module by module, testing each before moving to the next.
