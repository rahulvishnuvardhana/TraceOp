-- User feedback submitted from the in-app feedback prompt. Writes go through the
-- server route using the service role, which bypasses RLS. RLS is enabled with no
-- policies, so the anon and authenticated clients can neither read nor write it.
-- Only the service role (the API and the Supabase dashboard) can see submissions.

create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  message     text not null,
  rating      smallint,          -- optional 1..5
  page        text,              -- the route the user was on
  user_agent  text,
  created_at  timestamptz not null default now()
);

create index if not exists feedback_created_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;
