-- P9-T06: Allow edits to touchpoint note and timestamp.
-- Touchpoints remain append-only for existence (delete is still blocked).
-- Only `note` and `timestamp` columns are mutable; `source`, `activity_id`,
-- `user_id`, and `id` are immutable post-creation.

-- 1. Drop the blanket update-prevention trigger
drop trigger if exists trg_touchpoints_prevent_update on public.touchpoints;

-- 2. Create a new trigger that guards immutable columns
create or replace function public.guard_touchpoint_immutable_columns()
returns trigger
language plpgsql
as $$
begin
  if NEW.id <> OLD.id then
    raise exception 'touchpoint id cannot be changed';
  end if;
  if NEW.activity_id <> OLD.activity_id then
    raise exception 'touchpoint activity_id cannot be changed';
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
