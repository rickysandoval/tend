-- Google Calendar OAuth token storage
-- Stores per-user access/refresh tokens for Google Calendar API access.

create table if not exists public.google_calendar_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  token_expiry timestamptz not null,
  scopes text not null default 'https://www.googleapis.com/auth/calendar.readonly',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Auto-update timestamp
drop trigger if exists trg_google_calendar_tokens_set_updated_at on public.google_calendar_tokens;
create trigger trg_google_calendar_tokens_set_updated_at
before update on public.google_calendar_tokens
for each row execute function public.set_updated_at();

-- RLS
alter table public.google_calendar_tokens enable row level security;

create policy google_calendar_tokens_user_isolation on public.google_calendar_tokens
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);
