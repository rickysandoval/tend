# Runbook (Local Dev + Production Ops + Agent Resume)

This runbook defines the default commands and checks for working on this repo with `pnpm`, Supabase, and a Node API + Expo mobile app stack.

Use this as the operational source of truth for "how to start, verify, release, and resume."

**Quick reference (Full workflow):** `pnpm install` → `pnpm dev`; verify with `pnpm lint`, `pnpm typecheck`, `pnpm test`. DB: `db:migrate` for routine changes, `db:reset` for recovery only. See §3–§4 for scripts and local workflow; §5–§6 only if your task touches DB or OpenAPI.

## 1) Prerequisites

- Node.js: LTS (recommend 20.x)
- `pnpm`: installed globally
- Supabase account/project (local for dev, hosted for production)
- Google Cloud project (Calendar integration + Google Sign-In)
- EAS CLI: `npm install -g eas-cli` (for mobile builds)
- Railway account (for API hosting)

## 2) Initial Setup (First Time)

From repo root:

```sh
pnpm install
```

Create local env files when scaffolding is present:

- `.env`
- `apps/api/.env`
- `apps/mobile/.env`

Minimum expected variables (names may be adjusted during implementation):

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never exposed to client app)
- `API_PORT` (default `3001`)
- `EXPO_PUBLIC_API_URL`

## 3) Recommended Package Scripts (Target State)

These are the expected root scripts to standardize agent workflows.

- `pnpm dev` - run active app/services for local development
- `pnpm lint` - lint all workspace projects
- `pnpm typecheck` - run type checks
- `pnpm test` - run unit/integration tests
- `pnpm test:e2e` - run smoke e2e tests (MVP minimal)
- `pnpm verify` - lint + typecheck + test (pre-handoff gate)

If scripts are missing, create them as part of setup tickets (starting with `P1-T01`).

## 4) Local Development Workflow

Default sequence:

1. Pull latest changes and review `TASKS.md` for active ticket.
2. Install/update dependencies:
   - `pnpm install`
3. Start development stack:
   - `pnpm dev`
4. Implement scoped ticket changes only.
5. Run verification before handoff:
   - `pnpm lint`
   - `pnpm typecheck`
   - `pnpm test`

## 5) Supabase Workflow (MVP Default)

Routine local workflow is non-destructive:

1. Create migration for schema change.
2. Apply only pending migrations (forward-only):
   - `pnpm --filter @tldr/api db:migrate`
3. Validate endpoint behavior against the updated schema.
4. Include migration strategy notes in handoff (especially for data-preserving changes).

Use destructive reset only as a recovery fallback:

1. Reset local database:
   - `pnpm --filter @tldr/api db:reset`
2. Re-apply seed data.
3. Re-run verification checks.

`db:migrate` is the default day-to-day path. `db:reset` is intentionally not the default because it wipes lived-in local data and weakens temporal UX evaluation.

Rules:

- Never store service role key in client-side code.
- Keep user-scoped access checks enforced in API layer.
- Keep core domain invariants in domain/API logic, not only DB policies.
- Prefer additive migrations and staged backfills over drop-and-recreate changes.

## 6) OpenAPI and Contract Workflow

For any endpoint behavior change:

1. Update OpenAPI/contracts first.
2. Implement endpoint behavior.
3. Validate contract and implementation alignment.
4. Include examples for success/error where relevant.

No contract drift is allowed at handoff.

## 7) Pre-Handoff Quality Gate

Before marking a ticket done:

- acceptance criteria in `TASKS.md` are fully met
- lint/typecheck/tests pass for touched layers
- any architecture-affecting decision added to `DECISIONS.md`
- structured handoff entry completed using `AGENT_HANDOFF.md`

If not complete, mark ticket `in_progress` or `blocked` with clear reason.

## 8) Resume-From-Cold Checklist

Use this when coming back after a break:

1. Read, in order:
   - `ARCHITECTURE.md`
   - `IMPLEMENTATION_PLAN.md`
   - `TASKS.md`
   - latest entry format from `AGENT_HANDOFF.md`
2. Confirm active ticket and status.
3. Reinstall deps and run baseline checks:
   - `pnpm install`
   - `pnpm lint` (or nearest available equivalent)
4. Start only the next concrete step from last handoff.
5. End session with a new structured handoff.

## 9) Failure and Recovery

If local run fails:

1. Capture exact command + error output in handoff notes.
2. Determine if failure is:
   - environment/config issue
   - dependency/tooling issue
   - implementation regression
3. Apply minimal fix scoped to active ticket.
4. Re-run verification commands.

If blocked for external input, set ticket to `blocked` and document required decision.

## 10) Security Baselines

- Never commit secrets.
- Use least-privilege keys/scopes.
- Keep authentication and user scoping enforced server-side.
- Log only non-sensitive operational information.

---

# Production Operations

## 11) Environment Variables Reference

### API (Railway)

| Variable | Required | Notes |
|----------|----------|-------|
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Yes | Railway may assign automatically via `$PORT` |
| `HOST` | Yes | `0.0.0.0` |
| `SUPABASE_URL` | Yes | Production Supabase URL (e.g., `https://xxxxx.supabase.co`) |
| `SUPABASE_ANON_KEY` | Yes | From Supabase dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | From Supabase dashboard. **Never expose to client.** |
| `SUPABASE_JWT_SECRET` | Yes | From Supabase dashboard → Settings → API |
| `CORS_ORIGIN` | Yes | App origin. Use `*` for initial testing, tighten after. |
| `GOOGLE_CLIENT_ID` | Optional | For Google Calendar integration. Skip if not enabling calendar in prod yet. |
| `GOOGLE_CLIENT_SECRET` | Optional | For Google Calendar. |
| `GOOGLE_REDIRECT_URI` | Optional | `https://<your-railway-url>/calendar/callback` |

### Mobile (EAS Build / Expo Config)

| Variable | Required | Notes |
|----------|----------|-------|
| `EXPO_PUBLIC_API_URL` | Yes | Production API URL (e.g., `https://tend-api.up.railway.app`) |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Production Supabase URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Anon key (safe to embed in client — RLS protects data) |

These are baked into the app at build time via `app.config.js`. The `EXPO_PUBLIC_` prefix makes them available to the Expo build system.

## 12) Production Release Process

### Standard Release (no DB changes)

```bash
# 1. Develop and verify locally
pnpm verify   # lint + typecheck + test

# 2. Push to main
git push origin main

# 3. API deploys automatically on Railway (if auto-deploy is configured)
#    Or trigger manually from Railway dashboard

# 4. If mobile changes: build new binary
cd apps/mobile
eas build --platform android --profile preview   # APK for Android
# For iOS: eas build --platform ios --profile preview (see docs/ios-build-checklist.md)

# 5. Download from Expo dashboard (APK or iOS link), install on device
```

### Release with DB Migrations

**Order: DB first → API second → Mobile third. Always.**

```bash
# 1. Develop locally
#    Write migration, test with: pnpm --filter @tldr/api db:migrate
#    Verify app works against new schema locally
pnpm verify

# 2. Push migration to production Supabase
cd apps/api
supabase db push
# Review the migration diff. Confirm.

# 3. Verify in Supabase dashboard that tables/columns look correct

# 4. Deploy API
git push origin main
# Railway auto-deploys (or trigger manually)

# 5. If mobile changes: build + install new binary
cd apps/mobile
eas build --platform android --profile preview
# iOS: eas build --platform ios --profile preview (see docs/ios-build-checklist.md)
```

**Why this order:**
- API before migration → API queries non-existent columns → 500 errors.
- Migration before API → Old API still works (migrations are additive, new columns nullable).
- Mobile is always last — it depends on the API being correct.

### Migration Safety Rules

- **Always additive**: Add columns/tables. Don't drop or rename in the same release.
- **Nullable new columns**: So the old API version still works during the deploy window.
- **Backfill before constraints**: To add `NOT NULL`, first deploy nullable + backfill, then add the constraint in a second migration.
- **Test locally first**: Always `db:migrate` locally and verify before pushing to production.

## 13) Emergency Rollback

| Layer | How to Roll Back |
|-------|-----------------|
| **API** | Railway dashboard → redeploy previous version (one click). |
| **Mobile** | Keep the previous APK on your device. Reinstall it. |
| **DB** | Write a corrective **forward** migration. Supabase doesn't support rollback. This is why additive-only migrations matter. |

## 14) Pre-Production Security Checklist

Before the first production build:

- [ ] `SUPABASE_SERVICE_ROLE_KEY` is ONLY in Railway env vars (never in mobile code or git)
- [ ] `SUPABASE_JWT_SECRET` is ONLY in Railway env vars
- [ ] `/dev/auth` endpoint confirmed disabled in production (`NODE_ENV=production`)
- [ ] `CORS_ORIGIN` is set (even if `*` temporarily — add TODO to tighten)
- [ ] Google OAuth consent screen configured (can be "Testing" mode for personal use + up to 100 test users)
- [ ] Mobile stores only `SUPABASE_URL` and `SUPABASE_ANON_KEY` (both are safe to embed)
- [ ] `expo-secure-store` used for session/token persistence (not AsyncStorage)
- [ ] No `.env` files committed to git
- [ ] Seed data / dev fixtures are NOT deployed to production DB

