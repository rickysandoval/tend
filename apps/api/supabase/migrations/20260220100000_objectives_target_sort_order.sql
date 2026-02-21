-- Add optional target (free text) and sort_order (manual reorder within thread) to objectives.
-- Existing rows get null for both; new objectives can set them via API.

alter table public.objectives
  add column if not exists target text,
  add column if not exists sort_order integer;

comment on column public.objectives.target is 'Optional user-defined target (e.g. "by end of month")';
comment on column public.objectives.sort_order is 'Manual reorder within thread; lower = higher in list';
