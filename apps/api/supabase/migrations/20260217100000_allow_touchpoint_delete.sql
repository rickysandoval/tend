-- P16-T02: Allow touchpoint DELETE (ADR-0009 amendment).
-- Drops the trigger that blocked deletes; API will implement DELETE and recompute activity last_touched_at.

drop trigger if exists trg_touchpoints_prevent_delete on public.touchpoints;
