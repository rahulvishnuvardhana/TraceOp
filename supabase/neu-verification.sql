-- Northeastern email verification (one-time code). Run ONCE in Supabase SQL Editor.
--
-- Adds a verified-NEU flag to profiles and a short-lived OTP store. Any email may
-- create an account; this confirms the person controls a northeastern.edu address.
-- All access is server-side via the service role, so no RLS policies are granted to
-- the public/anon role (RLS on, zero policies = anon can read/write nothing).

alter table public.profiles add column if not exists neu_email text;
alter table public.profiles add column if not exists neu_verified boolean not null default false;

create table if not exists public.otp_codes (
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, purpose)
);

alter table public.otp_codes enable row level security;
-- No policies on purpose: only the server (service_role) touches this table.
