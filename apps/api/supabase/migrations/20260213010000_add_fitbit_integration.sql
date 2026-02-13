-- Fitbit integration: enum extension, token storage, integration config, dedup support.
-- Additive and forward-only per ADR-0013 and ADR-0016.

-- 1. Extend the touchpoint_source enum with 'fitbit'.
-- ALTER TYPE ... ADD VALUE is additive-only (cannot be rolled back in a transaction
-- on Postgres < 12, but Supabase uses 15+, so this works in a standard migration).
ALTER TYPE public.touchpoint_source ADD VALUE IF NOT EXISTS 'fitbit';

-- 2. Fitbit OAuth token storage (one row per user, upserted on connect/refresh).
CREATE TABLE IF NOT EXISTS public.fitbit_tokens (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  fitbit_user_id text NOT NULL,
  scope text NOT NULL,
  token_type text NOT NULL DEFAULT 'Bearer',
  expiry_date timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Fitbit integration config (one row per user: which activity to import to).
CREATE TABLE IF NOT EXISTS public.fitbit_integrations (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  target_activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Add external_id column to touchpoints for dedup of imported touchpoints.
-- Nullable — existing touchpoints have NULL and are unaffected.
ALTER TABLE public.touchpoints
  ADD COLUMN IF NOT EXISTS external_id text;

-- Partial unique index: prevents duplicate external_id per activity.
-- Only applies to rows where external_id IS NOT NULL.
CREATE UNIQUE INDEX IF NOT EXISTS idx_touchpoints_activity_external_id
  ON public.touchpoints (activity_id, external_id)
  WHERE external_id IS NOT NULL;

-- 5. updated_at triggers for new tables (reuse existing set_updated_at function).
DROP TRIGGER IF EXISTS trg_fitbit_tokens_set_updated_at ON public.fitbit_tokens;
CREATE TRIGGER trg_fitbit_tokens_set_updated_at
  BEFORE UPDATE ON public.fitbit_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_fitbit_integrations_set_updated_at ON public.fitbit_integrations;
CREATE TRIGGER trg_fitbit_integrations_set_updated_at
  BEFORE UPDATE ON public.fitbit_integrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. RLS: user isolation policies (defense in depth).
ALTER TABLE public.fitbit_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fitbit_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY fitbit_tokens_user_isolation ON public.fitbit_tokens
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY fitbit_integrations_user_isolation ON public.fitbit_integrations
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
