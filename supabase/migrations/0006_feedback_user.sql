-- Tie feedback to the signed-in user so you know who sent each note.
alter table public.feedback
  add column if not exists user_id uuid references auth.users(id) on delete set null;
