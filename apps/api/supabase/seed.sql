-- P10-T02: Rich temporal seed data for local UX evaluation.
-- Intent:
-- - Reflect realistic personal usage across life areas.
-- - Cover all activity states (idea/active/completed/archived).
-- - Cover all objective states (open/completed/archived).
-- - Include time-shifted touchpoints (today, recent, mid, month+, very old)
--   so overview quiet/reconnect logic is testable immediately after reset.

-- Deterministic local user for seeded data.
-- This pairs with /dev/auth (dev@tldr.local) and keeps all seeded records user-scoped.
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  is_sso_user,
  is_anonymous
)
values (
  '11111111-1111-4111-8111-111111111111',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'dev@tldr.local',
  crypt('dev-password-123!', gen_salt('bf')),
  timezone('utc', now()),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  timezone('utc', now()),
  timezone('utc', now()),
  false,
  false
)
on conflict (id) do update
set
  email = excluded.email,
  updated_at = timezone('utc', now());

-- Clear any previous records for this seeded user (defensive; reset is usually clean).
delete from public.activity_state_transitions where user_id = '11111111-1111-4111-8111-111111111111';
delete from public.touchpoints where user_id = '11111111-1111-4111-8111-111111111111';
delete from public.objectives where user_id = '11111111-1111-4111-8111-111111111111';
delete from public.activities where user_id = '11111111-1111-4111-8111-111111111111';

-- Activities (18 total, 7 life areas + completed/archived project examples).
insert into public.activities (id, user_id, name, category, state, gentle_interval_days, created_at, updated_at)
values
  -- Health / Self Care
  ('20000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Exercise', 'Health/Self Care', 'active', 3, timezone('utc', now()) - interval '60 days', timezone('utc', now()) - interval '1 day'),
  ('20000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Purpose App', 'Health/Self Care', 'idea', null, timezone('utc', now()) - interval '45 days', timezone('utc', now()) - interval '45 days'),
  ('20000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Solved', 'Health/Self Care', 'idea', null, timezone('utc', now()) - interval '40 days', timezone('utc', now()) - interval '40 days'),

  -- Music
  ('20000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Guitar', 'Music', 'active', 3, timezone('utc', now()) - interval '90 days', timezone('utc', now()) - interval '20 days'),
  ('20000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Singing', 'Music', 'active', 3, timezone('utc', now()) - interval '120 days', timezone('utc', now()) - interval '1 day'),
  ('20000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Guitar Classes', 'Music', 'active', 14, timezone('utc', now()) - interval '140 days', timezone('utc', now()) - interval '30 days'),
  ('20000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'Grounded (Original Song)', 'Music', 'active', null, timezone('utc', now()) - interval '210 days', timezone('utc', now()) - interval '20 days'),

  -- Hobbies
  ('20000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'Reading', 'Hobbies', 'active', null, timezone('utc', now()) - interval '150 days', timezone('utc', now()) - interval '1 day'),

  -- Projects
  ('20000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', 'Bookshelf', 'Projects', 'idea', null, timezone('utc', now()) - interval '80 days', timezone('utc', now()) - interval '7 days'),
  ('20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'Continuity App', 'Projects', 'active', null, timezone('utc', now()) - interval '35 days', timezone('utc', now())),
  ('20000000-0000-4000-8000-000000000011', '11111111-1111-4111-8111-111111111111', 'BidBear', 'Projects', 'active', 14, timezone('utc', now()) - interval '70 days', timezone('utc', now()) - interval '10 days'),
  -- Completed one-day build done about a month ago; created the day before.
  ('20000000-0000-4000-8000-000000000017', '11111111-1111-4111-8111-111111111111', 'Cookbook Stand', 'Projects', 'completed', null, timezone('utc', now()) - interval '31 days', timezone('utc', now()) - interval '30 days'),
  -- Archived example: considered, then intentionally dropped.
  ('20000000-0000-4000-8000-000000000018', '11111111-1111-4111-8111-111111111111', 'Woodworking Side Table Concept', 'Projects', 'archived', null, timezone('utc', now()) - interval '90 days', timezone('utc', now()) - interval '75 days'),

  -- Relationships
  ('20000000-0000-4000-8000-000000000012', '11111111-1111-4111-8111-111111111111', 'Date Night', 'Relationships', 'active', 7, timezone('utc', now()) - interval '180 days', timezone('utc', now()) - interval '1 day'),
  ('20000000-0000-4000-8000-000000000013', '11111111-1111-4111-8111-111111111111', 'Friends', 'Relationships', 'active', null, timezone('utc', now()) - interval '365 days', timezone('utc', now()) - interval '3 days'),

  -- Service
  ('20000000-0000-4000-8000-000000000014', '11111111-1111-4111-8111-111111111111', 'Volunteering', 'Service', 'active', 14, timezone('utc', now()) - interval '150 days', timezone('utc', now()) - interval '30 days'),

  -- Work
  ('20000000-0000-4000-8000-000000000015', '11111111-1111-4111-8111-111111111111', 'Conditionally Required', 'Work', 'active', null, timezone('utc', now()) - interval '120 days', timezone('utc', now()) - interval '14 days'),
  ('20000000-0000-4000-8000-000000000016', '11111111-1111-4111-8111-111111111111', 'Vuln Management', 'Work', 'active', 7, timezone('utc', now()) - interval '200 days', timezone('utc', now()) - interval '2 days');

-- Objectives:
-- - open/completed/archived states represented
-- - includes realistic labels from the requirements pass
insert into public.objectives (
  id,
  activity_id,
  user_id,
  label,
  status,
  created_at,
  completed_at,
  archived_at,
  updated_at
)
values
  -- Singing
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'learn lyrics for IGWYVW', 'open', timezone('utc', now()) - interval '25 days', null, null, timezone('utc', now()) - interval '1 day'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'learn lyrics for Bless the Telephone', 'open', timezone('utc', now()) - interval '25 days', null, null, timezone('utc', now()) - interval '1 day'),

  -- Grounded (Original Song)
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'finish music', 'open', timezone('utc', now()) - interval '45 days', null, null, timezone('utc', now()) - interval '5 days'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'finish lyrics', 'open', timezone('utc', now()) - interval '45 days', null, null, timezone('utc', now()) - interval '5 days'),
  -- Completed 6 months ago, later archived.
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'write second verse', 'archived', timezone('utc', now()) - interval '7 months', timezone('utc', now()) - interval '6 months', timezone('utc', now()) - interval '5 months 20 days', timezone('utc', now()) - interval '5 months 20 days'),

  -- Reading
  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'Start Sayre', 'completed', timezone('utc', now()) - interval '12 days', timezone('utc', now()) - interval '1 day', null, timezone('utc', now()) - interval '1 day'),
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'Finish Sayre', 'open', timezone('utc', now()) - interval '1 day', null, null, timezone('utc', now()) - interval '1 day'),

  -- Bookshelf
  ('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', 'make plans', 'open', timezone('utc', now()) - interval '20 days', null, null, timezone('utc', now()) - interval '7 days'),

  -- Continuity App
  ('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'Initial app setup and build', 'completed', timezone('utc', now()) - interval '20 days', timezone('utc', now()) - interval '1 day', null, timezone('utc', now()) - interval '1 day'),
  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'finalize activity/areas UI/UX', 'open', timezone('utc', now()) - interval '20 days', null, null, timezone('utc', now()) - interval '1 day'),
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'GCal connectivity', 'open', timezone('utc', now()) - interval '20 days', null, null, timezone('utc', now()) - interval '1 day'),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'fitbit connectivity', 'open', timezone('utc', now()) - interval '20 days', null, null, timezone('utc', now()) - interval '1 day'),

  -- BidBear
  ('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000011', '11111111-1111-4111-8111-111111111111', 'create prd', 'open', timezone('utc', now()) - interval '15 days', null, null, timezone('utc', now()) - interval '10 days'),

  -- Conditionally Required
  ('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000015', '11111111-1111-4111-8111-111111111111', 'grid ui', 'open', timezone('utc', now()) - interval '25 days', null, null, timezone('utc', now()) - interval '14 days'),

  -- Cookbook Stand (all done in one day, month ago)
  ('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000017', '11111111-1111-4111-8111-111111111111', 'find design', 'completed', timezone('utc', now()) - interval '30 days', timezone('utc', now()) - interval '30 days', null, timezone('utc', now()) - interval '30 days'),
  ('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000017', '11111111-1111-4111-8111-111111111111', 'make stand', 'completed', timezone('utc', now()) - interval '30 days', timezone('utc', now()) - interval '30 days', null, timezone('utc', now()) - interval '30 days');

-- Touchpoints:
-- Includes exact relative timing requested by human review.
insert into public.touchpoints (id, activity_id, user_id, timestamp, note, source, created_at)
values
  -- Exercise
  ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '1 day', 'Alchemy class', 'manual', timezone('utc', now()) - interval '1 day'),

  -- Singing
  ('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '1 day', 'singing in the car', 'manual', timezone('utc', now()) - interval '1 day'),

  -- Guitar Classes
  ('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '30 days', 'diatonic chord progression class', 'manual', timezone('utc', now()) - interval '30 days'),

  -- Reading
  ('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '1 day', 'quick touch', 'manual', timezone('utc', now()) - interval '1 day'),

  -- Bookshelf
  ('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '7 days', 'completed workshop safety class, can now use big tools', 'manual', timezone('utc', now()) - interval '7 days'),

  -- Continuity App (yesterday and today)
  ('40000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '1 day', 'did initial app setup and build', 'manual', timezone('utc', now()) - interval '1 day'),
  ('40000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', timezone('utc', now()), null, 'manual', timezone('utc', now())),

  -- BidBear
  ('40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000011', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '10 days', 'met with luke and talked product, ran into issue with updating DB had to pause', 'manual', timezone('utc', now()) - interval '10 days'),

  -- Date Night
  ('40000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000012', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '1 day', 'went to movies to see Send Help', 'manual', timezone('utc', now()) - interval '1 day'),

  -- Friends
  ('40000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000013', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '3 days', 'superbowl party', 'manual', timezone('utc', now()) - interval '3 days'),

  -- Volunteering
  ('40000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000014', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '30 days', 'First time volunteering solo at Food Bank of the Rockies', 'manual', timezone('utc', now()) - interval '30 days'),

  -- Work activities
  ('40000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000015', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '14 days', null, 'manual', timezone('utc', now()) - interval '14 days'),
  ('40000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000016', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '2 days', null, 'manual', timezone('utc', now()) - interval '2 days'),

  -- Completed project done in one day a month ago
  ('40000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000017', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '30 days', null, 'manual', timezone('utc', now()) - interval '30 days'),

  -- Archived project touchpoint (older, covers very stale recency)
  ('40000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000018', '11111111-1111-4111-8111-111111111111', timezone('utc', now()) - interval '75 days', 'decided not to pursue this build', 'manual', timezone('utc', now()) - interval '75 days');

-- Derive activities.last_touched_at from touchpoint history.
update public.activities a
set last_touched_at = tp.max_ts
from (
  select activity_id, max(timestamp) as max_ts
  from public.touchpoints
  where user_id = '11111111-1111-4111-8111-111111111111'
  group by activity_id
) tp
where a.id = tp.activity_id;
