-- TraceOp testimonials — table + Row Level Security.
--
-- Run this ONCE in Supabase (SQL Editor -> paste -> Run). Idempotent: safe to re-run.
--
-- SECURITY MODEL (mirrors the BayState Ghilli pattern):
--   * The PUBLIC (anon key) can read ONLY rows where published = true.
--   * NOBODY can write via the anon key. All writes happen server-side in
--     /api/feedback using the service_role key, which bypasses RLS.
--   * Only a chosen display_name + the quote + the rating are ever public. The
--     user's email/identity lives in auth.users and the private `feedback` table,
--     never here.
--
-- PUBLISH RULE (enforced in /api/feedback, not the DB):
--   * A user must opt in (consent checkbox) for their feedback to become a testimonial.
--   * rating >= 4  -> published = true  (appears on the landing immediately).
--   * rating <  4  -> published = false (pending; you approve it by flipping
--     `published` to true in the Supabase Table Editor).

create extension if not exists "pgcrypto";

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 80),
  quote text not null check (char_length(quote) between 3 and 2000),
  rating smallint check (rating is null or rating between 1 and 5),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id)
);

-- Public reads only ever touch published rows; index that path.
create index if not exists testimonials_published_idx
  on public.testimonials (published, created_at desc);

alter table public.testimonials enable row level security;

-- Anonymous visitors may read published testimonials only.
drop policy if exists "read published" on public.testimonials;
create policy "read published"
  on public.testimonials for select
  using (published = true);

-- No insert/update/delete policies for anon/authenticated on purpose: all writes go
-- through the server (service_role), which is exempt from RLS. Nothing a user posts
-- appears publicly unless the publish rule above (or you, manually) sets published.
