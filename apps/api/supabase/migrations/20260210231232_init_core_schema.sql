create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'activity_state') then
    create type public.activity_state as enum ('idea', 'active', 'completed', 'archived');
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'objective_status') then
    create type public.objective_status as enum ('open', 'completed', 'archived');
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'touchpoint_source') then
    create type public.touchpoint_source as enum ('manual', 'mva', 'agent');
  end if;
end
$$;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  category text,
  state public.activity_state not null default 'idea',
  last_touched_at timestamptz,
  gentle_interval_days integer check (gentle_interval_days is null or gentle_interval_days > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.objectives (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(trim(label)) > 0),
  status public.objective_status not null default 'open',
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  archived_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.touchpoints (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  timestamp timestamptz not null,
  note text,
  source public.touchpoint_source not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.activity_state_transitions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_state public.activity_state not null,
  to_state public.activity_state not null,
  transitioned_at timestamptz not null default timezone('utc', now()),
  source public.touchpoint_source not null default 'manual',
  note text
);

create index if not exists idx_activities_user_state on public.activities (user_id, state);
create index if not exists idx_activities_user_updated on public.activities (user_id, updated_at desc);
create index if not exists idx_objectives_activity on public.objectives (activity_id);
create index if not exists idx_objectives_user_status on public.objectives (user_id, status);
create index if not exists idx_touchpoints_activity_timestamp on public.touchpoints (activity_id, timestamp desc);
create index if not exists idx_touchpoints_user_timestamp on public.touchpoints (user_id, timestamp desc);
create index if not exists idx_activity_transitions_activity_time on public.activity_state_transitions (activity_id, transitioned_at desc);
create index if not exists idx_activity_transitions_user_time on public.activity_state_transitions (user_id, transitioned_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_activities_set_updated_at on public.activities;
create trigger trg_activities_set_updated_at
before update on public.activities
for each row execute function public.set_updated_at();

drop trigger if exists trg_objectives_set_updated_at on public.objectives;
create trigger trg_objectives_set_updated_at
before update on public.objectives
for each row execute function public.set_updated_at();

create or replace function public.enforce_child_user_match()
returns trigger
language plpgsql
as $$
declare
  activity_owner uuid;
begin
  select user_id into activity_owner
  from public.activities
  where id = new.activity_id;

  if activity_owner is null then
    raise exception 'activity % does not exist', new.activity_id;
  end if;

  if new.user_id <> activity_owner then
    raise exception 'user_id must match parent activity owner';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_objectives_enforce_user_match on public.objectives;
create trigger trg_objectives_enforce_user_match
before insert or update on public.objectives
for each row execute function public.enforce_child_user_match();

drop trigger if exists trg_touchpoints_enforce_user_match on public.touchpoints;
create trigger trg_touchpoints_enforce_user_match
before insert or update on public.touchpoints
for each row execute function public.enforce_child_user_match();

drop trigger if exists trg_activity_state_transitions_enforce_user_match on public.activity_state_transitions;
create trigger trg_activity_state_transitions_enforce_user_match
before insert or update on public.activity_state_transitions
for each row execute function public.enforce_child_user_match();

create or replace function public.prevent_touchpoint_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'touchpoints are append-only; updates/deletes are not allowed';
end;
$$;

drop trigger if exists trg_touchpoints_prevent_update on public.touchpoints;
create trigger trg_touchpoints_prevent_update
before update on public.touchpoints
for each row execute function public.prevent_touchpoint_mutation();

drop trigger if exists trg_touchpoints_prevent_delete on public.touchpoints;
create trigger trg_touchpoints_prevent_delete
before delete on public.touchpoints
for each row execute function public.prevent_touchpoint_mutation();

alter table public.activities enable row level security;
alter table public.objectives enable row level security;
alter table public.touchpoints enable row level security;
alter table public.activity_state_transitions enable row level security;

create policy activities_user_isolation on public.activities
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy objectives_user_isolation on public.objectives
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy touchpoints_user_isolation on public.touchpoints
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy activity_state_transitions_user_isolation on public.activity_state_transitions
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);
