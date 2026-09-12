-- Account-bound user profile. One row per auth user (id = auth.users id). The row
-- is created automatically on signup by the handle_new_user trigger. Users can read
-- and update their own row, but never change the id or email (guarded below), so
-- those stay the stable unique identifiers.

create table if not exists public.profiles (
  id                       uuid primary key references auth.users(id) on delete cascade,
  email                    text not null,
  name                     text,
  program                  text,
  school                   text,
  skills                   text,
  research_interests       text,
  coursework               text,
  github_url               text,
  resume_highlights        text,
  extra_context            text,
  eligibility              text,
  follow_up_threshold_days int not null default 7,
  onboarded                boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- No insert / delete policy: rows are created by the trigger and removed via account deletion.

-- Keep id, email and created_at immutable on update; always bump updated_at.
create or replace function public.profiles_guard() returns trigger language plpgsql as $$
begin
  new.id := old.id;
  new.email := old.email;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_guard_trg on public.profiles;
create trigger profiles_guard_trg before update on public.profiles for each row execute function public.profiles_guard();

-- Create the profile row when a new auth user is inserted.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
