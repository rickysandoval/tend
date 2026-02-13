-- Feedback table: write-once user feedback from beta testers.
-- No updated_at trigger — feedback rows are immutable once created.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(trim(message)) > 0),
  screen_context text,
  app_version text,
  platform text,
  created_at timestamptz not null default now()
);

-- Index for efficient querying by user + time
create index if not exists idx_feedback_user_created
  on public.feedback (user_id, created_at desc);

-- RLS: user isolation (defense in depth — API uses service role key)
alter table public.feedback enable row level security;

create policy feedback_user_isolation on public.feedback
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
