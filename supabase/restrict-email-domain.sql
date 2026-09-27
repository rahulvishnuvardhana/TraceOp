-- Restrict all sign-ups to Northeastern email domains at the DATABASE level.
--
-- The app already blocks non-Northeastern emails in the auth server actions, but that
-- only covers the app's own UI. This trigger enforces the same rule directly on
-- auth.users, so a signup attempted straight against the Supabase Auth API (with the
-- public anon key) is rejected too. Run ONCE in the Supabase SQL Editor. Idempotent.
--
-- Allowed: northeastern.edu, neu.edu, husky.neu.edu, and any subdomain of those.
-- To change the allow-list, edit the domains in the function below and re-run.

create or replace function public.enforce_northeastern_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  domain text := lower(split_part(coalesce(new.email, ''), '@', 2));
begin
  if domain = '' or not (
        domain = 'northeastern.edu' or domain like '%.northeastern.edu'
     or domain = 'neu.edu'          or domain like '%.neu.edu'
  ) then
    raise exception 'Sign-ups are restricted to Northeastern email addresses (name@northeastern.edu).'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_northeastern_email on auth.users;
create trigger enforce_northeastern_email
  before insert on auth.users
  for each row execute function public.enforce_northeastern_email();
