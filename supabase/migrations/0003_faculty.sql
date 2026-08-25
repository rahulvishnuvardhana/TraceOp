-- Global master directory of Northeastern faculty, built by a one-time offline
-- scrape (scripts/scrape-neu-faculty.mjs) from public college directories via the
-- sanctioned Firecrawl path + Khoury's public WP REST API. Faculty are GLOBAL
-- (not per-user): anyone may read; only the service role (the scraper) writes.
-- The per-user `professors` table is unchanged — "Track" copies a directory row
-- into a user's own list.
--
-- Provenance + email-verification are first-class: `email_verified=false` means the
-- address is a convention guess (f.last@northeastern.edu), never to be bulk-emailed.

create table if not exists public.faculty_directory (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  dept            text,                     -- e.g. 'ECE', 'Computer Sciences'
  college         text,                     -- e.g. 'COE', 'Khoury'
  title           text,                     -- Professor, Associate Professor, …
  email           text,
  email_verified  boolean not null default false,  -- false = convention guess
  faculty_page    text unique not null,     -- canonical profile URL (conflict key)
  research_summary text,
  hiring_status   text not null default 'unknown',  -- yes | maybe | no | unknown
  hiring_note     text,
  papers          jsonb not null default '[]'::jsonb,
  collaborators   text,
  citations       integer,
  topics          text,
  grants          jsonb not null default '[]'::jsonb,
  linkedin_url    text,
  scholar_url     text,
  github_url      text,
  lab_name        text,
  lab_website     text,
  openalex_id     text,
  source          text,                     -- 'khoury-wp' | 'coe-firecrawl' | …
  scraped_at      timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create index if not exists faculty_dir_college_idx on public.faculty_directory (college);
create index if not exists faculty_dir_dept_idx    on public.faculty_directory (dept);
create index if not exists faculty_dir_name_idx    on public.faculty_directory (name);

alter table public.faculty_directory enable row level security;

-- Global public directory data: readable by anon + authenticated. Writes are
-- service-role only (the service key bypasses RLS; no insert/update policy granted).
drop policy if exists faculty_directory_read on public.faculty_directory;
create policy faculty_directory_read on public.faculty_directory for select using (true);
