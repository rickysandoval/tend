# Runbook (Local Dev + Agent Resume)

This runbook defines the default commands and checks for working on this repo with `pnpm`, Supabase, and a Node API + Expo mobile app stack.

Use this as the operational source of truth for "how to start, verify, and resume."

## 1) Prerequisites

- Node.js: LTS (recommend 20.x)
- `pnpm`: installed globally
- Supabase account/project (MVP)
- Google Cloud project for future Calendar integration (Phase 5)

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

