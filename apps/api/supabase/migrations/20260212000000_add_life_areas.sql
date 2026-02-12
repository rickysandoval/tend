-- P12-T04: Add life_areas table, activities.life_area_id FK, and backfill from category.
-- Strategy: additive, forward-only. Does NOT drop the category column.

-- ──────────────────────────────────────────────
-- 1. Create life_areas table
-- ──────────────────────────────────────────────

create table if not exists public.life_areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text,
  sort_order integer,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Case-insensitive per-user uniqueness on trimmed name
create unique index if not exists idx_life_areas_user_name_unique
  on public.life_areas (user_id, lower(trim(name)));

-- Index for user-scoped listing
create index if not exists idx_life_areas_user
  on public.life_areas (user_id);

-- ──────────────────────────────────────────────
-- 2. Add updated_at trigger (matches existing pattern)
-- ──────────────────────────────────────────────

drop trigger if exists trg_life_areas_set_updated_at on public.life_areas;
create trigger trg_life_areas_set_updated_at
before update on public.life_areas
for each row execute function public.set_updated_at();

-- ──────────────────────────────────────────────
-- 3. Enable RLS + user isolation policy
-- ──────────────────────────────────────────────

alter table public.life_areas enable row level security;

create policy life_areas_user_isolation on public.life_areas
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- ──────────────────────────────────────────────
-- 4. Add life_area_id FK on activities
-- ──────────────────────────────────────────────

alter table public.activities
  add column if not exists life_area_id uuid references public.life_areas (id) on delete set null;

create index if not exists idx_activities_user_life_area
  on public.activities (user_id, life_area_id);

-- ──────────────────────────────────────────────
-- 5. Backfill: create life_areas from distinct categories + assign colors
-- ──────────────────────────────────────────────

-- Color palette names (must match mobile LifeAreaColors order)
do $$
declare
  palette text[] := array['sage', 'rose', 'ocean', 'amber', 'lavender', 'terra', 'teal', 'plum'];
begin
  -- Insert one life_area per user per distinct non-empty category
  insert into public.life_areas (user_id, name, color, sort_order, created_at, updated_at)
  select
    a.user_id,
    trim(a.category),
    palette[1 + (abs(hashtext(lower(trim(a.category)))) % array_length(palette, 1))],
    row_number() over (partition by a.user_id order by lower(trim(a.category))),
    min(a.created_at),
    timezone('utc', now())
  from public.activities a
  where a.category is not null
    and trim(a.category) <> ''
  group by a.user_id, trim(a.category)
  on conflict (user_id, lower(trim(name))) do nothing;

  -- Set life_area_id on activities that match by category
  update public.activities act
  set life_area_id = la.id
  from public.life_areas la
  where act.user_id = la.user_id
    and act.category is not null
    and lower(trim(act.category)) = lower(trim(la.name))
    and act.life_area_id is null;
end
$$;
