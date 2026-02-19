-- P19-T03: Activity -> Thread naming migration.
-- Forward-only: rename enum, tables, columns, indexes, triggers, RLS, and functions.
-- No backwards compatibility (beta, single user).

-- 1. Drop triggers that reference activities / activity_state_transitions / activity_id
drop trigger if exists trg_touchpoints_guard_immutable on public.touchpoints;
drop trigger if exists trg_objectives_enforce_user_match on public.objectives;
drop trigger if exists trg_touchpoints_enforce_user_match on public.touchpoints;
drop trigger if exists trg_activity_state_transitions_enforce_user_match on public.activity_state_transitions;
drop trigger if exists trg_activities_set_updated_at on public.activities;

-- 2. Drop RLS policies (so we can rename tables)
drop policy if exists activities_user_isolation on public.activities;
drop policy if exists activity_state_transitions_user_isolation on public.activity_state_transitions;

-- 3. Rename enum
alter type public.activity_state rename to thread_state;

-- 4. Rename tables
alter table public.activities rename to threads;
alter table public.activity_state_transitions rename to thread_state_transitions;

-- 5. Rename columns
alter table public.objectives rename column activity_id to thread_id;
alter table public.touchpoints rename column activity_id to thread_id;
alter table public.thread_state_transitions rename column activity_id to thread_id;
alter table public.fitbit_integrations rename column target_activity_id to target_thread_id;

-- 6. Rename indexes (table threads, ex activities)
alter index if exists idx_activities_user_state rename to idx_threads_user_state;
alter index if exists idx_activities_user_updated rename to idx_threads_user_updated;
alter index if exists idx_activities_user_life_area rename to idx_threads_user_life_area;

alter index if exists idx_objectives_activity rename to idx_objectives_thread;
alter index if exists idx_touchpoints_activity_timestamp rename to idx_touchpoints_thread_timestamp;
alter index if exists idx_touchpoints_activity_external_id rename to idx_touchpoints_thread_external_id;

alter index if exists idx_activity_transitions_activity_time rename to idx_thread_transitions_thread_time;
alter index if exists idx_activity_transitions_user_time rename to idx_thread_transitions_user_time;

-- 7. Recreate enforce_child_user_match to reference threads and thread_id
create or replace function public.enforce_child_user_match()
returns trigger
language plpgsql
as $$
declare
  thread_owner uuid;
begin
  select user_id into thread_owner
  from public.threads
  where id = new.thread_id;

  if thread_owner is null then
    raise exception 'thread % does not exist', new.thread_id;
  end if;

  if new.user_id <> thread_owner then
    raise exception 'user_id must match parent thread owner';
  end if;

  return new;
end;
$$;

-- 8. Recreate triggers
create trigger trg_threads_set_updated_at
before update on public.threads
for each row execute function public.set_updated_at();

create trigger trg_objectives_enforce_user_match
before insert or update on public.objectives
for each row execute function public.enforce_child_user_match();

create trigger trg_touchpoints_enforce_user_match
before insert or update on public.touchpoints
for each row execute function public.enforce_child_user_match();

create trigger trg_thread_state_transitions_enforce_user_match
before insert or update on public.thread_state_transitions
for each row execute function public.enforce_child_user_match();

-- 9. Touchpoint immutable guard: thread_id cannot be changed
create or replace function public.guard_touchpoint_immutable_columns()
returns trigger
language plpgsql
as $$
begin
  if NEW.id <> OLD.id then
    raise exception 'touchpoint id cannot be changed';
  end if;
  if NEW.thread_id <> OLD.thread_id then
    raise exception 'touchpoint thread_id cannot be changed';
  end if;
  if NEW.user_id <> OLD.user_id then
    raise exception 'touchpoint user_id cannot be changed';
  end if;
  if NEW.source <> OLD.source then
    raise exception 'touchpoint source cannot be changed';
  end if;
  return NEW;
end;
$$;

create trigger trg_touchpoints_guard_immutable
before update on public.touchpoints
for each row execute function public.guard_touchpoint_immutable_columns();

-- 10. RLS policies
create policy threads_user_isolation on public.threads
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy thread_state_transitions_user_isolation on public.thread_state_transitions
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);
