-- Persistent cache of discovered job postings, maintained by the 12-hr refresh
-- cron (/api/cron/refresh-jobs). Only public ATS fields are stored, each row keeps
-- its canonical `url`, and nothing is redistributed beyond the app. Jobs are GLOBAL
-- (not per-user): anyone may read; only the service role (cron) writes.

create table if not exists public.job_postings (
  id              uuid primary key default gen_random_uuid(),
  url             text unique not null,     -- canonical posting URL (conflict key)
  title           text not null,
  company         text,
  location        text,                     -- raw ATS free-text
  country         text,                     -- 'US' | 'Other' | 'Unknown' (derived)
  remote          boolean default false,
  source          text,                     -- greenhouse | lever | ashby
  role_category   text,                     -- derived (ML/AI, Data, Software, …)
  company_tier    text,                     -- derived (Startup | Mid | Large)
  posted_at       timestamptz,
  description     text,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  last_checked_at timestamptz not null default now(),
  status          text not null default 'open',   -- open | closed | unknown
  closed_at       timestamptz
);

create index if not exists job_postings_country_posted_idx on public.job_postings (country, posted_at desc);
create index if not exists job_postings_status_idx         on public.job_postings (status);
create index if not exists job_postings_category_idx       on public.job_postings (role_category);
create index if not exists job_postings_tier_idx           on public.job_postings (company_tier);

alter table public.job_postings enable row level security;

-- Global public data: readable by anon + authenticated. Writes are service-role
-- only (the service key bypasses RLS, so no insert/update policy is granted).
drop policy if exists job_postings_read on public.job_postings;
create policy job_postings_read on public.job_postings for select using (true);
