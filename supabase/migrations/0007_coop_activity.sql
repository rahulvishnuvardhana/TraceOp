-- TraceOp — per-user co-op pipeline + activity log.
-- Mirrors the professors table pattern: a client_id from the browser's
-- generateId() for dedup on migration, plus a full jsonb blob of the record.

-- ── Co-op jobs (per-user; migrated from localStorage `CoopJob`) ──
create table if not exists coop_jobs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  client_id   text,                         -- original in-browser id, for dedup/migration
  title       text,
  company     text,
  status      text not null default 'Saved',
  url         text,
  applied_at  timestamptz,
  data        jsonb not null default '{}',  -- full CoopJob blob
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists coop_jobs_user_idx on coop_jobs (user_id);
create unique index if not exists coop_jobs_user_client_idx on coop_jobs (user_id, client_id);

-- ── Activity log (per-user; migrated from localStorage `LogEntry`) ──
create table if not exists activity_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  client_ts   timestamptz,                  -- the LogEntry.ts stamped in the browser
  type        text not null,
  data        jsonb not null default '{}',  -- full LogEntry blob
  created_at  timestamptz not null default now()
);
create index if not exists activity_log_user_idx on activity_log (user_id, client_ts desc);
-- Dedup so re-syncing the same browser log never inserts a row twice.
create unique index if not exists activity_log_user_dedup_idx on activity_log (user_id, client_ts, type);

-- ── Row Level Security: owner-only, matching the 0001 pattern ──
alter table coop_jobs    enable row level security;
alter table activity_log enable row level security;

do $$
declare t text;
begin
  foreach t in array array['coop_jobs','activity_log'] loop
    execute format($f$
      create policy %1$s_owner on %1$s
        for all to authenticated
        using (user_id = auth.uid())
        with check (user_id = auth.uid());
    $f$, t);
  end loop;
end $$;
