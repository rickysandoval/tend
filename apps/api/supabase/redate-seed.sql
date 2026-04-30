-- Shift all seed timestamps forward so the most recent touchpoint lands at ~now.
-- Run after db:reset (or any time seed data feels stale) without a full reset.
-- Only touches the deterministic dev user; safe to run repeatedly.

DO $$
DECLARE
  anchor timestamptz := '2026-02-11 23:30:37+00';
  shift interval := now() - anchor;
BEGIN
  UPDATE public.touchpoints
  SET
    timestamp   = timestamp   + shift,
    created_at  = created_at  + shift
  WHERE user_id = '11111111-1111-4111-8111-111111111111';

  UPDATE public.threads
  SET
    last_touched_at = last_touched_at + shift,
    created_at      = created_at      + shift,
    updated_at      = updated_at      + shift
  WHERE user_id = '11111111-1111-4111-8111-111111111111';

  UPDATE public.objectives
  SET
    created_at   = created_at   + shift,
    updated_at   = updated_at   + shift,
    completed_at = completed_at + shift,
    archived_at  = archived_at  + shift
  WHERE user_id = '11111111-1111-4111-8111-111111111111';
END $$;
