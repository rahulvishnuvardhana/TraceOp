-- TraceOp — initial schema for the RA/TA position-hunt copilot.
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Storage layer for: professor intel, RAG embeddings, email threads,
-- follow-up drafts (approve-before-send), alerts, and Web Push subs.

create extension if not exists vector;      -- pgvector (RAG)
create extension if not exists pgcrypto;    -- gen_random_uuid()

-- ── Professors (per-user; migrated from localStorage `Contact`) ──
create table if not exists professors (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  client_id   text,                         -- original in-browser generateId(), for dedup/migration
  name        text,
  email       text,
  dept        text,
  area        text,
  status      text not null default 'Not contacted',
  emailed_at  timestamptz,
  data        jsonb not null default '{}',  -- full Contact blob (papers, grants, links, pitch, notes…)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists professors_user_idx on professors (user_id);
create unique index if not exists professors_user_client_idx on professors (user_id, client_id);

-- ── Per-professor intel embeddings (RAG) ─────────────────────────
create table if not exists professor_chunks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  professor_id uuid not null references professors(id) on delete cascade,
  content      text not null,
  embedding    vector(384),                 -- all-MiniLM-L6-v2 (Transformers.js)
  created_at   timestamptz not null default now()
);
create index if not exists professor_chunks_prof_idx on professor_chunks (professor_id);
create index if not exists professor_chunks_embedding_idx
  on professor_chunks using hnsw (embedding vector_cosine_ops);

-- ── Shared outreach-norms corpus embeddings (read-only to users) ──
create table if not exists kb_chunks (
  id         uuid primary key default gen_random_uuid(),
  doc        text not null,
  section    text,
  content    text not null,
  embedding  vector(384),
  created_at timestamptz not null default now()
);
create index if not exists kb_chunks_embedding_idx
  on kb_chunks using hnsw (embedding vector_cosine_ops);

-- ── Email threads + messages (Microsoft Graph) ───────────────────
create table if not exists email_threads (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users(id) on delete cascade default auth.uid(),
  professor_id           uuid not null references professors(id) on delete cascade,
  graph_conversation_id  text,
  subject                text,
  status                 text not null default 'sent',   -- sent | replied | closed
  last_outbound_at       timestamptz,
  last_inbound_at        timestamptz,
  created_at             timestamptz not null default now()
);
create index if not exists email_threads_user_idx on email_threads (user_id);
create index if not exists email_threads_conv_idx on email_threads (graph_conversation_id);

create table if not exists email_messages (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade default auth.uid(),
  thread_id           uuid not null references email_threads(id) on delete cascade,
  graph_message_id    text,
  internet_message_id text,
  direction           text not null check (direction in ('outbound','inbound')),
  from_addr           text,
  subject             text,
  body_preview        text,
  received_at         timestamptz,
  created_at          timestamptz not null default now()
);
create index if not exists email_messages_thread_idx on email_messages (thread_id);

-- ── Follow-up drafts (nothing sends without user approval) ───────
create table if not exists follow_ups (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  professor_id  uuid not null references professors(id) on delete cascade,
  thread_id     uuid references email_threads(id) on delete set null,
  kind          text not null check (kind in ('cold','reply')),
  draft_subject text,
  draft_body    text,
  due_at        timestamptz,
  state         text not null default 'pending' check (state in ('pending','approved','sent','dismissed')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists follow_ups_user_state_idx on follow_ups (user_id, state);

-- ── In-app / push alerts ─────────────────────────────────────────
create table if not exists alerts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  type         text not null,                -- reply_received | followup_due
  professor_id uuid references professors(id) on delete cascade,
  thread_id    uuid references email_threads(id) on delete set null,
  title        text,
  body         text,
  read         boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists alerts_user_unread_idx on alerts (user_id, read);

create table if not exists push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- ── Graph OAuth tokens (SERVER/CRON ONLY) ────────────────────────
-- RLS enabled with NO policies → only the service-role key can touch this.
-- NOTE: encrypt refresh_token at rest via Supabase Vault / pgsodium before prod.
create table if not exists graph_tokens (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  refresh_token text,
  access_token  text,
  expires_at    timestamptz,
  updated_at    timestamptz not null default now()
);

-- ── Row Level Security ───────────────────────────────────────────
alter table professors         enable row level security;
alter table professor_chunks   enable row level security;
alter table email_threads      enable row level security;
alter table email_messages     enable row level security;
alter table follow_ups         enable row level security;
alter table alerts             enable row level security;
alter table push_subscriptions enable row level security;
alter table kb_chunks          enable row level security;
alter table graph_tokens       enable row level security;

-- Per-user tables: owner-only access.
do $$
declare t text;
begin
  foreach t in array array[
    'professors','professor_chunks','email_threads','email_messages',
    'follow_ups','alerts','push_subscriptions'
  ] loop
    execute format($f$
      create policy %1$s_owner on %1$s
        for all to authenticated
        using (user_id = auth.uid())
        with check (user_id = auth.uid());
    $f$, t);
  end loop;
end $$;

-- Shared corpus: any signed-in user may read; only service role may write.
create policy kb_chunks_read on kb_chunks
  for select to authenticated using (true);

-- graph_tokens: intentionally NO policies → service role only.

-- ── RAG retrieval: professor intel + shared norms, ranked by cosine ──
create or replace function match_chunks(
  query_embedding    vector(384),
  match_professor_id uuid default null,
  match_count        int  default 6
)
returns table (source text, content text, similarity float)
language sql stable
security invoker          -- respects RLS: only the caller's professor_chunks are visible
as $$
  (
    select 'professor'::text as source,
           pc.content,
           1 - (pc.embedding <=> query_embedding) as similarity
    from professor_chunks pc
    where match_professor_id is null or pc.professor_id = match_professor_id
    order by pc.embedding <=> query_embedding
    limit match_count
  )
  union all
  (
    select 'kb'::text as source,
           kc.content,
           1 - (kc.embedding <=> query_embedding) as similarity
    from kb_chunks kc
    order by kc.embedding <=> query_embedding
    limit match_count
  )
  order by similarity desc
  limit match_count;
$$;
