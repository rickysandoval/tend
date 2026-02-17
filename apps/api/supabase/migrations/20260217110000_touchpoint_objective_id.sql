-- P16-T03: Add objective_id to touchpoints and source 'objective' (ADR-0020).
-- When an objective is deleted, its completion touchpoint is kept with objective_id set to null.

alter type public.touchpoint_source add value if not exists 'objective';

alter table public.touchpoints
  add column if not exists objective_id uuid null
  references public.objectives(id) on delete set null;

create index if not exists idx_touchpoints_objective_id
  on public.touchpoints(objective_id)
  where objective_id is not null;
