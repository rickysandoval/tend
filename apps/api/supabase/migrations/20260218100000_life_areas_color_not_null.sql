-- P18-T02: Enforce life_areas.color NOT NULL; reset existing to 10-color palette in order.
-- Palette order matches apps/mobile/constants/Colors.ts LifeAreaColors (assign from front).
-- Not backwards compatible (beta).

-- 1. Backfill: set color for all existing rows in deterministic order (sort_order, name, id)
--    Assign palette names in sequence: terra, amber, sage, teal, ocean, lavender, plum, rose, forest, slate
do $$
declare
  palette text[] := array['terra', 'amber', 'sage', 'teal', 'ocean', 'lavender', 'plum', 'rose', 'forest', 'slate'];
  r record;
  i int := 0;
begin
  for r in
    select id from public.life_areas
    order by sort_order nulls last, name, id
  loop
    update public.life_areas
    set color = palette[1 + (i % array_length(palette, 1))],
        updated_at = timezone('utc', now())
    where id = r.id;
    i := i + 1;
  end loop;
end
$$;

-- 2. Default for new rows
alter table public.life_areas
  alter column color set default 'terra';

-- 3. Enforce NOT NULL
alter table public.life_areas
  alter column color set not null;
