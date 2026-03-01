# Agent Handoff Protocol (Structured)

Use this template at the end of every meaningful work session so another agent (or future you) can resume with minimal ambiguity.

**Workflow tiers:** For small, single-package tasks use the **Light** tier and the short handoff template in `AGENT_WORKFLOW_TIERS.md`. For complex or multi-package work use the **Full** tier and the template below.

**Full tier read:** When loading this file for Full workflow, read only the **template** (sections above) and the **last 2–3 handoff entries** at the bottom (blocks after the last `---`). Older entries are in `docs/archive/AGENT_HANDOFF_archive.md`; no need to load them for routine work.

## Handoff Quality Bar

A handoff is complete only if it includes:

- current objective and scope boundaries
- exact status of active ticket(s)
- concrete next action that can be started immediately
- validation evidence (tests/checks run)
- known risks/blockers and how to unblock
- migration strategy notes when DB schema/seed/constraints are touched (forward migration vs reset rationale)

## Session Header (Required)

- Date:
- Agent/session identifier:
- Branch name:
- Primary ticket ID(s): (from `TASKS.md`, e.g., `P1-T03`)
- Related docs reviewed:
  - `prd.md`
  - `ARCHITECTURE.md`
  - `IMPLEMENTATION_PLAN.md`
  - `TASKS.md`
  - `DECISIONS.md` (if architecture-impacting)

## 1) Objective and Scope

- Goal for this session (1-2 sentences):
- In-scope:
- Out-of-scope:
- Definition of done for this session:

## 2) Current Status Snapshot

- Ticket status updates:
  - `P*-T*`: `todo|in_progress|blocked|done`
- Progress summary:
  - completed:
  - in progress:
  - not started:

## 3) Changes Made

- Files changed:
  - `path/to/file`
- Why each change was made:
  - `path/to/file`: reason
- Contract or schema changes:
  - OpenAPI updated? `yes/no`
  - DB migration added? `yes/no`
  - Migration strategy note (if DB touched): [forward-only path used, reset requirement, and why]
  - Domain invariant changed? `yes/no`

## 4) Validation Evidence

- Commands run:
  - `pnpm ...`
- Results:
  - lint:
  - typecheck:
  - tests:
- Manual verification performed:
  - flow/screen/endpoint:
  - observed result:

## 5) Risks, Blockers, and Assumptions

- Risks introduced:
- Open questions:
- Blockers (if any):
  - blocker:
  - required input/decision:
  - workaround attempted:
- Assumptions made:

## 6) Next Action (Must Be Immediately Actionable)

- Recommended next ticket:
- First concrete step:
- Expected outcome after next step:
- If next step fails:
  - fallback path:

## 7) Parallelization Safety Check

Fill this before suggesting multiple concurrent agents.

- Contracts stable for touched scope? `yes/no`
- Any overlapping files/packages with other active work? `yes/no`
- Safe split proposal (if yes):
  - Agent A:
  - Agent B:
  - Agent C:
- If no, why sequential-only:

## 8) Decision Log Update Check

- Architecture-affecting change made? `yes/no`
- If yes:
  - Added/updated entry in `DECISIONS.md`? `yes/no`
  - Decision ID(s):

## 9) Copy-Paste Resume Prompt

Use this as the exact kickoff prompt for the next agent session:

```text
Resume work on ticket <TICKET_ID> using `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, and `TASKS.md` as source of truth. Start by confirming current status from the latest handoff entry, then execute the next action exactly as listed. Keep changes scoped to the ticket acceptance criteria, run lint/typecheck/tests for touched layers, and produce a new structured handoff at the end.
```

---

## Minimal Example Entry

- Date: 2026-02-10
- Agent/session identifier: agent-01
- Branch name: main
- Primary ticket ID(s): `P1-T03`
- Goal for this session: Draft OpenAPI v1 scaffold for core resources.
- Ticket status updates:
  - `P1-T03`: `in_progress`
- Files changed:
  - `packages/contracts/openapi.yaml`
- Validation evidence:
  - `pnpm -w lint` -> pass
  - contract validation -> pass
- Blockers:
  - Need decision on pagination envelope for list endpoints.
- Next action:
  - Finalize error schema and add examples for each core resource.

---

## Phase 13 Completion — 2026-02-12

### Summary

Phase 13 (Go Live — Tend Android APK) is **complete**. All 6 tickets are done. The app is live and installable on Android with Google Sign-In auth.

### Infrastructure Deployed

- **API**: Railway at `https://tldrapi-production-715f.up.railway.app`
- **Database + Auth**: Supabase (remote project `stovvbejdxsxewyprrby`)
- **Mobile**: EAS Build (preview APK) with `com.rickysan.tend` package
- **CI**: GitHub Actions workflow (`.github/workflows/ci.yml`) — typecheck + unit tests on push/PR

### Additional Changes Made During Deployment

1. **Domain package build** (`packages/domain`):
   - Switched from `tsc` to `tsup` for single-file bundled output
   - Added `.js` extensions to internal imports for Node.js ESM compatibility
   - Added `outDir`/`rootDir` to tsconfig, `build`/`dev` scripts to package.json

2. **Test separation**:
   - Route tests renamed to `*.integration.test.ts` (need Supabase)
   - `test` script excludes integration tests (CI-safe)
   - `test:integration` script runs full suite (local dev with Supabase)

3. **Auth test fix** (`apps/api/src/middleware/auth.test.ts`):
   - Used `vi.hoisted` to pin `SUPABASE_JWT_SECRET` env var before config module loads
   - Tests now pass regardless of environment (local or Railway)

4. **EAS/Expo monorepo fixes**:
   - Created `apps/mobile/index.js` as explicit expo-router entry point
   - Moved EAS project config from monorepo root into `apps/mobile`
   - Updated slug to `tldr` (matches EAS project registration)
   - Updated Android package to `com.rickysan.tend`
   - Hardcoded EAS `projectId` in `app.config.js`

5. **Railway build**:
   - Added `"packageManager": "pnpm@10.22.0"` to root `package.json`
   - Build command: `pnpm --filter @tldr/domain build && pnpm --filter @tldr/api build && pnpm -r --if-present typecheck && pnpm -r --if-present test`

6. **Security hardening** (from security review):
   - `.gitignore`: added `google-services.json`, `*.keystore`, `*.jks`
   - PKCE flow enabled (`flowType: "pkce"`)
   - SecureStore chunking for iOS 2048-byte limit
   - Error message sanitization on login screen
   - 401 interceptor for automatic session refresh/logout
   - `console.warn` in web localStorage catch blocks

### Smoke Test Results

- App opens to login screen
- "Sign in with Google" completes full OAuth flow via Supabase
- User lands on authenticated Overview tab
- APK installed and running on real Android device

### Next Phase

Phase 13 is complete. The app is live. Next work would be product iteration, bug fixes, or new feature phases as defined in `ROADMAP.md`.

---

## Phase 14 Handoff — Settings, Feedback & Fitbit Integration

### P14-T01 — Settings screen scaffold

- **Scope**: New `/settings` screen with Integrations, Account, and About sections. Gear icon replaces sign-out button in Overview header.
- **Status**: Done
- **Files changed**: `apps/mobile/app/settings.tsx` (new), `apps/mobile/app/_layout.tsx`, `apps/mobile/app/(tabs)/_layout.tsx`
- **Validation**: `pnpm --filter @tldr/mobile typecheck` — pass
- **Notes**: Expo Router typed routes required regeneration after adding new route.

### P14-T02 — Feedback: DB table + migration

- **Scope**: `public.feedback` table with RLS, user isolation policy, index.
- **Status**: Done
- **Files changed**: `apps/api/supabase/migrations/20260213000000_add_feedback.sql` (new)
- **Validation**: Migration is additive, forward-only.

### P14-T03 — Feedback: OpenAPI contract + POST endpoint

- **Scope**: `POST /feedback` endpoint — contract-first in OpenAPI, then Fastify route + integration tests.
- **Status**: Done
- **Files changed**: `packages/contracts/openapi.yaml`, `apps/api/src/routes/feedback.ts` (new), `apps/api/src/routes/feedback.integration.test.ts` (new), `apps/api/src/server.ts`
- **Validation**: All typechecks + tests + drift check pass.

### P14-T04 — Feedback: Draggable floating button + sheet (mobile)

- **Scope**: Global `FeedbackButton` (draggable, edge-snapping) with modal sheet, TanStack Query mutation, auto-captures route/version/platform.
- **Status**: Done
- **Files changed**: `apps/mobile/components/FeedbackButton.tsx` (new), `apps/mobile/lib/api/feedback.ts` (new), `apps/mobile/hooks/use-feedback.ts` (new), `apps/mobile/app/_layout.tsx`
- **Validation**: `pnpm --filter @tldr/mobile typecheck` — pass.

### P14-T05 — Fitbit: Register developer application (SKIPPED)

- **Status**: Skipped (human-manual). Agent stubbed env vars; owner will fill in real credentials.

### P14-T06 — Fitbit: DB tables + migration

- **Scope**: `fitbit_tokens`, `fitbit_integrations` tables; `ALTER TYPE touchpoint_source ADD VALUE 'fitbit'`; `external_id` column on touchpoints with partial unique index; RLS + triggers.
- **Status**: Done
- **Files changed**: `apps/api/supabase/migrations/20260213010000_add_fitbit_integration.sql` (new)
- **Validation**: Migration is additive, forward-only per ADR-0013.

### P14-T07 — Fitbit: Domain updates + API mapper/route adjustments

- **Scope**: `TouchpointSource` union includes `"fitbit"`, `Touchpoint` includes `externalId`, `formatFitbitWorkoutNote` helper, mapper + route updates for `external_id` and `validSources`.
- **Status**: Done
- **Files changed**: `packages/domain/src/types.ts`, `packages/domain/src/fitbit.ts` (new), `packages/domain/src/fitbit.test.ts` (new), `packages/domain/src/index.ts`, `apps/api/src/lib/mappers.ts`, `apps/api/src/routes/touchpoints.ts`, `apps/api/src/config.ts`
- **Validation**: All typechecks + tests pass after domain rebuild.

### P14-T08 — Fitbit: OpenAPI contract updates

- **Scope**: 7 new Fitbit endpoints in OpenAPI spec, `Fitbit` tag, updated `TouchpointSource` enum + `externalId` fields.
- **Status**: Done
- **Files changed**: `packages/contracts/openapi.yaml`
- **Validation**: `swagger-cli validate` — pass.

### P14-T09 — Fitbit: OAuth API routes

- **Scope**: `GET /fitbit/consent-url`, `POST /fitbit/callback`, `GET /fitbit/status`, `POST /fitbit/disconnect`. Service module in `fitbit.ts` with token exchange/refresh.
- **Status**: Done
- **Files changed**: `apps/api/src/lib/fitbit.ts` (new), `apps/api/src/routes/fitbit.ts` (new), `apps/api/src/routes/fitbit.integration.test.ts` (new), `apps/api/src/server.ts`
- **Validation**: All typechecks + tests + drift check pass. Stubs added for T10/T11 endpoints to satisfy drift.

### P14-T10 — Fitbit: Integration config API routes

- **Scope**: `GET /fitbit/integration`, `PUT /fitbit/integration` — full implementation replacing stubs.
- **Status**: Done
- **Files changed**: `apps/api/src/routes/fitbit.ts`
- **Validation**: All typechecks + tests pass.

### P14-T11 — Fitbit: Sync logic

- **Scope**: `syncFitbitWorkouts` — fetches workout logs from Fitbit API, deduplicates via `external_id`, creates touchpoints, updates `last_synced_at`. `POST /fitbit/sync` route calls it.
- **Status**: Done
- **Files changed**: `apps/api/src/lib/fitbit-sync.ts` (new), `apps/api/src/routes/fitbit.ts`
- **Validation**: All typechecks + tests pass.

### P14-T12 — Fitbit: Settings UI

- **Scope**: `FitbitSettingsCard` component with OAuth connect flow (`WebBrowser.openAuthSessionAsync`), activity picker (chips), sync status, disconnect confirmation. API client + TanStack Query hooks.
- **Status**: Done
- **Files changed**: `apps/mobile/lib/api/fitbit.ts` (new), `apps/mobile/hooks/use-fitbit.ts` (new), `apps/mobile/components/FitbitSettingsCard.tsx` (new), `apps/mobile/app/settings.tsx`
- **Validation**: `pnpm --filter @tldr/mobile typecheck` — pass.

### P14-T13 — Fitbit: Activity detail — connection badge + sync button

- **Scope**: Fitbit "connected" badge in activity detail hero zone when the activity is the Fitbit target. Manual sync button + last-synced timestamp. Source label "Fitbit" in touchpoint timeline and edit sheet.
- **Status**: Done
- **Files changed**: `apps/mobile/app/activity/[id].tsx`, `apps/mobile/components/TouchpointTimeline.tsx`, `apps/mobile/components/EditTouchpointSheet.tsx`
- **Validation**: `pnpm --filter @tldr/mobile typecheck` — pass.

### P14-T14 — Fitbit: Auto-sync on app open

- **Scope**: `useFitbitAutoSync` hook — fires on app open/foreground, throttled to 15-minute intervals. Checks Fitbit connection status, triggers sync silently, invalidates touchpoint/activity caches. Failures are completely swallowed (no error UI).
- **Status**: Done
- **Files changed**: `apps/mobile/hooks/use-fitbit-auto-sync.ts` (new), `apps/mobile/app/_layout.tsx`
- **Validation**: `pnpm -r typecheck` — all pass. `pnpm -r test` — all pass (68 tests across 7 files).

---

### Phase 14 Summary

**Phase 14 is complete.** All 13 engineering tickets are `done` (P14-T05 was human-manual, skipped).

#### What shipped:

1. **Settings screen** — New `/settings` screen with Integrations, Account, and About sections. Gear icon in header replaces sign-out button.

2. **In-app feedback** — Full vertical slice:
   - DB: `public.feedback` table with RLS
   - API: `POST /feedback` with validation + integration tests
   - Mobile: Draggable floating feedback button with modal sheet, auto-captures route/version/platform

3. **Fitbit integration** — Full vertical slice:
   - DB: `fitbit_tokens`, `fitbit_integrations` tables; `touchpoint_source` enum extended; `external_id` column + dedup index on touchpoints
   - Domain: `formatFitbitWorkoutNote` helper, `TouchpointSource` includes `"fitbit"`, `Touchpoint` includes `externalId`
   - Contracts: 7 new Fitbit endpoints in OpenAPI spec
   - API: OAuth flow (consent URL → callback → token exchange/refresh), integration config CRUD, workout sync with deduplication
   - Mobile: Settings card with OAuth connect, activity picker, sync status/button, disconnect. Activity detail badge + inline sync. Auto-sync on app open (15-min throttle).

#### Quality gates:
- `pnpm -r typecheck` — all 5 packages pass
- `pnpm -r test` — 68 tests across 7 files, all pass
- `pnpm --filter @tldr/contracts validate` — OpenAPI spec valid
- API drift check — all 32 endpoints accounted for

#### Remaining for full Fitbit operation:
- P14-T05: Owner must register Fitbit developer application and set `FITBIT_CLIENT_ID` / `FITBIT_CLIENT_SECRET` / `FITBIT_REDIRECT_URI` env vars
- Run `pnpm --filter @tldr/api db:migrate` to apply the two new migrations (feedback + fitbit)

#### Next action:
Phase 14 complete — **pausing for human review** per workflow rules.

#### Release hardening note (future):
- Tighten `apps/api/src/config.ts` for production startup:
  - Require explicit `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_JWT_SECRET` in production (no fallback defaults).
  - Require explicit `CORS_ORIGIN` allowlist in production (avoid `*`).

---

## Handoff — 2026-02-15 (Product direction: WhatsNextSection)

- **Scope:** `apps/mobile/components/WhatsNextSection.tsx` — two UX refinements.
- **No ticket yet** — treat as backlog polish; Light tier is fine.

### 1. Filter logic

Current: shows anything untouched for 7 days, ignores `gentleIntervalDays`.

**New rule:** show an activity only if:
- **(A)** It has nudges (`gentleIntervalDays` set) and is past its nudge time, **or**
- **(B)** It hasn't been touched in 30+ days (regardless of nudges).

Use `isGentlyInactive` from `apps/mobile/lib/activity-helpers.ts` for (A). Add a separate 30-day fallback for (B). Activities with "No nudges" that were touched 2 weeks ago should NOT appear.

### 2. Redundancy (single-activity areas)

Current: header "Friends · 1w ago" + pill "Friends" = redundant.

**Change:** For areas with exactly one activity, render a single tappable chip with name + recency inline (e.g. `"Friends · 1w ago"`). No separate header row. Multi-activity areas keep header + multiple pills.

### 3. Recency on chips, not header

**Change:** Always put the "xd ago" / recency on each chip (e.g. `"Exercise · 3d ago"`), not on the life area header. Header is just the area name; recency is per-activity since each has its own `lastTouchedAt`.

- Files: `WhatsNextSection.tsx`, optionally `activity-helpers.ts` if you extract/ reuse logic.
- Validation: `pnpm --filter @tldr/mobile typecheck` and manual check on Overview.

---

## Handoff — 2026-02-15 (Tech Lead: Life Area Visualization implementation plan)

- **Ticket:** Phase 15 — P15-T01 through P15-T04 (Life Area Visualization).
- **Summary:** Implementation plan and task breakdown for the "Where you've been lately" visualization are done. **Tooling:** Roll our own circle packing layout (pure JS in `apps/mobile/lib`) + **react-native-svg** for rendering; no chart library, no d3. Data from existing Overview (life area groups + `lastTouchedAt`); no new API. See `docs/life-area-visualization-spec.md` and `docs/life-area-visualization-implementation-plan.md`.
- **Files touched:** `docs/life-area-visualization-implementation-plan.md` (new), `DECISIONS.md` (ADR-0019), `TASKS.md` (Phase 15 + P15-T01–P15-T04), `AGENT_HANDOFF.md` (this entry).
- **Validation:** N/A (planning only).
- **Next step:** Engineering agent can start with **P15-T01** (weight computation), then P15-T02 (circle packing), P15-T03 (LifeAreaVisualization component + react-native-svg), P15-T04 (Overview integration). Execute in order; run mobile typecheck and tests after each task.

---

## Handoff — 2026-02-15 (Phase 15 — Life Area Visualization complete)

- **Tickets:** P15-T01, P15-T02, P15-T03, P15-T04 (all `done`).
- **Summary:** Implemented "Where you've been lately" per spec and implementation plan. Weight computation from `LifeAreaGroup[]` (recency + inverse-decay, MIN_WEIGHT for quiet areas), pure circle packing in `circle-packing.ts`, `LifeAreaVisualization` with react-native-svg (circles, tap → onSelect, empty state), Overview card wired after WhatsNextSection with weights → pack → component; tap navigates to `/life-area/${id}` (skips when id is null).
- **Files:** `apps/mobile/lib/weight-from-life-areas.ts`, `apps/mobile/lib/weight-from-life-areas.test.ts`, `apps/mobile/lib/circle-packing.ts`, `apps/mobile/lib/circle-packing.test.ts`, `apps/mobile/components/LifeAreaVisualization.tsx`, `apps/mobile/app/(tabs)/index.tsx`; added dep `react-native-svg` in `apps/mobile/package.json`.
- **Validation:** `pnpm --filter @tldr/mobile typecheck` and `pnpm --filter @tldr/mobile test` — 70 tests pass.
- **Next step:** Phase 15 complete. No follow-up tickets in TASKS for this phase; optional: tune weight formula or radius range, add animation on data change (spec deferred).

---

## Handoff — 2026-02-17 (Phase 16 tasks added + Tech-lead review)

- **Tickets:** P16-T01–P16-T05 added to TASKS.md (Touchpoint delete + objective-completion touchpoint).
- **Summary:** Tasks added per user decision: Option A (when objective is deleted, keep touchpoint, set objective_id to null). Tech-lead review: boundaries correct (domain/contract/API/mobile); vertical-slice order — delete first (T02), then objective_id + source (T03), then objectives PATCH behavior (T04), then mobile delete UI (T05). Recommendation: use a shared API helper for recomputing activity last_touched_at after any touchpoint delete (DELETE handler + objectives un-complete).
- **Next step:** Engineering agent implements P16-T01 → P16-T05 in order.

---

## Handoff — 2026-02-17 (Phase 16 — Touchpoint delete + objective-completion touchpoint complete)

- **Tickets:** P16-T01–P16-T05 (all `done`).
- **Summary:** Implemented touchpoint DELETE (ADR-0009 amendment), objective-completion touchpoint (ADR-0020), and mobile delete UI.
- **Changes:**
  - **ADR:** Amended ADR-0009 (allow DELETE, recompute last_touched_at); added ADR-0020 (objective_id, source "objective", create on complete / remove on un-complete, ON DELETE SET NULL).
  - **DB:** Migration `20260217100000_allow_touchpoint_delete.sql` drops delete trigger; `20260217110000_touchpoint_objective_id.sql` adds objective_id (FK objectives ON DELETE SET NULL), index, and enum value 'objective'.
  - **Contract:** DELETE /touchpoints/:id returns 204; TouchpointSource + objective; Touchpoint and CreateTouchpointRequest have optional objectiveId.
  - **Domain:** TouchpointSource includes "objective"; Touchpoint has optional objectiveId.
  - **API:** DELETE handler with recomputeActivityLastTouched helper; POST touchpoints accepts objectiveId and source "objective"; PATCH rejects objectiveId; objectives PATCH creates touchpoint on complete (idempotent), deletes it on un-complete.
  - **Mobile:** deleteTouchpoint API, useDeleteTouchpoint (optimistic remove), EditTouchpointSheet "Remove from timeline" with confirmation; SOURCE_LABELS objective.
- **Validation:** `pnpm --filter @tldr/domain typecheck|test`, `pnpm --filter @tldr/contracts validate`, `pnpm --filter @tldr/api typecheck|test`, `pnpm --filter @tldr/mobile typecheck` all pass. Integration tests for touchpoint DELETE and objective-completion touchpoint require `pnpm --filter @tldr/api db:migrate` to be run (delete trigger must be dropped; objective_id migration applied).
- **Migration note:** If local DB has migration history mismatch, run `db:migrate` after resolving (or `db:reset` for a clean state). Then `pnpm --filter @tldr/api test:integration` will pass touchpoint and objective completion tests.
- **Next step:** Phase 16 complete. No further tickets in this phase.

---

## Handoff — 2026-02-18 (Light)

- Ticket: `P17-T01` — done
- Summary: Life area chart filter: session state `excludedFromChartIds`, filter icon on visualization card, ChartFilterSheet (bottom sheet) with one row per life area (name + color swatch + Switch). Viz filters areas before weights/pack; optional subtitle "Excluding X" when any excluded; empty state when all excluded.
- Files changed: `apps/mobile/components/ChartFilterSheet.tsx` (new), `apps/mobile/components/LifeAreaVisualization.tsx`, `apps/mobile/app/(tabs)/index.tsx`
- Validation: `pnpm --filter @tldr/mobile typecheck` — pass
- Next: Phase 17 complete (single ticket). No follow-up in TASKS for P17.

---

## Handoff — 2026-02-18 (Phase 18 start: archive + palette + migration)

- **Tickets:** Archive setup; P18-T01, P18-T08, P18-T02 (done).
- **Summary:** (1) Created **TASKS_ARCHIVE.md** with Phases 1–17; trimmed **TASKS.md** to Status legend + pointer to archive + Phase 18. Added **TASKS_ARCHIVE.md** to `.cursorindexingignore`; updated **AGENT_WORKFLOW_TIERS.md** so agents don't load the archive. (2) **P18-T01:** Replaced 8-color `LifeAreaColors` with 10 colors (terra, amber, sage, teal, ocean, lavender, plum, rose, forest, slate), ordered for distinguishability (warm→cool spread; forest/slate at end). (3) **P18-T08:** Palette preview screen at **/palette** (no in-app links); `app/palette.tsx` + Stack.Screen in `_layout.tsx`. (4) **P18-T02:** Migration `20260218100000_life_areas_color_not_null.sql` backfills all `life_areas.color` in order (sort_order, name, id) with the 10 palette names, sets default `'terra'`, adds NOT NULL.
- **Files:** `TASKS_ARCHIVE.md` (new), `TASKS.md` (trimmed), `.cursorindexingignore`, `AGENT_WORKFLOW_TIERS.md`, `apps/mobile/constants/Colors.ts`, `apps/mobile/app/palette.tsx` (new), `apps/mobile/app/_layout.tsx`, `apps/api/supabase/migrations/20260218100000_life_areas_color_not_null.sql` (new).
- **Validation:** `pnpm --filter @tldr/mobile typecheck` and `test` pass; `pnpm --filter @tldr/api db:migrate` applies new migration.
- **Next:** P18-T03 (domain + API: validate color palette/hex, "next available" on create).
---

## Handoff — 2026-02-19 (Light)

- Ticket: `P18-T03` — done
- Summary: Domain validates life area color as one of 10 palette names (case-sensitive) or hex (#RRGGBB / #RGB); API POST /life-areas assigns next available palette color when color omitted (first in order not used by user; reuse first when all 10 used). Contract and API tests updated.
- Files changed: `packages/domain/src/validation.ts`, `packages/domain/src/validation.test.ts`, `packages/contracts/openapi.yaml`, `apps/api/src/routes/life-areas.ts`, `apps/api/src/routes/life-areas.integration.test.ts`, `apps/api/package.json`, `apps/api/vitest.integration.config.ts` (new).
- Validation: `pnpm --filter @tldr/domain typecheck` + `test`, `pnpm --filter @tldr/contracts validate`, `pnpm --filter @tldr/api typecheck` + `test` pass; life-areas integration tests (15) pass via `pnpm --filter @tldr/api test:integration` (vitest.integration.config.ts added for Vitest 4; script fixed).
- Next: P18-T04 (PATCH /life-areas/:id and mobile client for name + color).
---

## Handoff — 2026-02-19 (Light)

- Ticket: `P18-T04` — done
- Summary: PATCH /life-areas/:id with optional name and color (same validation as create); API updates only provided fields and rejects empty color; mobile client `updateLifeArea(id, body)` and `useUpdateLifeArea()` with invalidation of list and detail.
- Files changed: `packages/contracts/openapi.yaml`, `apps/api/src/routes/life-areas.ts`, `apps/api/src/routes/life-areas.integration.test.ts`, `apps/mobile/lib/api/types.ts`, `apps/mobile/lib/api/life-areas.ts`, `apps/mobile/hooks/use-life-areas.ts`.
- Validation: `pnpm --filter @tldr/contracts validate`, `pnpm --filter @tldr/domain typecheck` + `test`, `pnpm --filter @tldr/api typecheck` + `test` pass; life-areas integration tests (21) pass via `pnpm exec vitest run --config vitest.integration.config.ts src/routes/life-areas.integration.test.ts`. Full `test:integration` has pre-existing failures in activities and fitbit (unchanged by this ticket). `pnpm --filter @tldr/mobile typecheck` pass.
- Next: P18-T05 (Life area settings screen/sheet: name + color with picker, hex, palette).

---

## Handoff — 2026-02-19 (Light)

- Ticket: `P18-T05` — done
- Summary: Life area settings from Detail screen: header Settings (cog) opens LifeAreaSettingsSheet. Sheet has editable name, color (hex input, 10-color palette strip with greyed-out when used by another area, hue+lightness picker); contrast warning for too-light colors; "also set to this color" when palette shared; Save/Cancel calls PATCH and invalidates.
- Files changed: `apps/mobile/lib/color-utils.ts` (new), `apps/mobile/components/LifeAreaSettingsSheet.tsx` (new), `apps/mobile/app/life-area/[id].tsx`.
- Validation: `pnpm --filter @tldr/mobile typecheck` pass.
- Next: P18-T06 (Resolve and display custom hex color across the app).

---

## Handoff — 2026-02-19 (Light)

- Ticket: `P18-T06` — done
- Summary: resolveLifeAreaColor now treats hex (#RRGGBB/#RGB) as custom color: returns { accent, tint } with hexToTint-derived tint. ResolvedLifeAreaColor type (palette entry or { accent, tint }); all consumers (LifeAreaGroup, ActivityCard, ShelfActivityCard, LifeAreaVisualization, weight-from-life-areas, chart filter, thread detail, create/edit activity) use same resolve so custom hex displays everywhere.
- Files changed: `apps/mobile/lib/color-utils.ts`, `apps/mobile/lib/life-areas.ts`, `apps/mobile/lib/life-areas.test.ts`, `apps/mobile/lib/weight-from-life-areas.ts`, `apps/mobile/components/ActivityCard.tsx`, `apps/mobile/components/ShelfActivityCard.tsx`, `apps/mobile/components/ShelfLifeAreaSection.tsx`, `apps/mobile/components/LifeAreaVisualization.tsx`.
- Validation: `pnpm --filter @tldr/mobile typecheck` and `test` pass (66 tests).
- Next: P18-T07 (Life area detail bubble colors stable, optional cleanup).

---

## Handoff — 2026-02-19 (Light)

- Ticket: `P18-T07` — done
- Summary: Life Area Detail bubble viz now uses the life area's resolved color for every bubble (one color per area). Color is computed before activityVizItems and passed into the mapped items instead of index-based LifeAreaColors; adding/removing threads no longer reshuffles bubble colors.
- Files changed: `apps/mobile/app/life-area/[id].tsx`.
- Validation: `pnpm --filter @tldr/mobile typecheck` pass.
- Next: Phase 18 has no further `todo` tickets in TASKS.md; next phase or backlog.

---

## Phase 19 — Activity → Thread migration (P19-T01, P19-T02 done)

- **Date:** 2026-02-19
- **Tickets:** P19-T01 done, P19-T02 done
- **P19-T01 (OpenAPI):** Paths `/activities` → `/threads`, `/activities/{activityId}` → `/threads/{threadId}`, `/activities/{activityId}/transitions` → `/threads/{threadId}/transitions`. Tag Activities → Threads. Schemas Activity → Thread, ActivityState → ThreadState, ActivityResponse → ThreadResponse, etc.; parameter ActivityId → ThreadId. All activityId → threadId in Objective, Touchpoint, CreateObjectiveRequest, CreateTouchpointRequest; Fitbit targetActivityId → targetThreadId. Example IDs act_123 → thr_123; error example "Invalid thread transition".
- **Files:** `packages/contracts/openapi.yaml`
- **Validation:** `pnpm --filter @tldr/contracts validate` — pass.
- **P19-T02 (Domain):** Types Activity → Thread, ActivityState → ThreadState; Objective.activityId → threadId, Touchpoint.activityId → threadId. Validation LIMITS.activityName → threadName, validateActivityName → validateThreadName. Lifecycle ACTIVITY_TRANSITIONS → THREAD_TRANSITIONS, canTransitionActivityState → canTransitionThreadState, assertValidActivityTransition → assertValidThreadTransition; error "Invalid thread transition". getFitbitDisplayActivityName unchanged (Fitbit workout concept).
- **Files:** `packages/domain/src/types.ts`, `validation.ts`, `lifecycle.ts`, `validation.test.ts`, `lifecycle.test.ts`
- **Validation:** `pnpm --filter @tldr/domain typecheck` and `test` — pass (39 tests).
- **Next:** P19-T03 (DB migration: tables, enum, columns, triggers, RLS, seed to Thread).

---

## Phase 19 — P19-T03 done

- **Ticket:** P19-T03 (DB migration)
- **Summary:** One forward-only migration renames enum activity_state -> thread_state; tables activities -> threads, activity_state_transitions -> thread_state_transitions; columns activity_id -> thread_id (objectives, touchpoints, thread_state_transitions), target_activity_id -> target_thread_id (fitbit_integrations). Indexes, triggers, enforce_child_user_match(), guard_touchpoint_immutable_columns(), and RLS policies updated. seed.sql uses threads and thread_id.
- **Files:** `apps/api/supabase/migrations/20260219000000_activity_to_thread_rename.sql`, `apps/api/supabase/seed.sql`
- **Validation:** `pnpm --filter @tldr/api db:migrate` and `db:reset` — pass.
- **Next:** P19-T04 (API routes, mappers, fitbit, recompute to Thread).

---

## Phase 19 — P19-T04 done

- **Ticket:** P19-T04 (API routes, mappers, fitbit, recompute)
- **Summary:** Renamed routes/activities.ts to threads.ts (threadRoutes, /threads, threadId); mappers ThreadRow, mapThread, Objective/Touchpoint thread_id->threadId; recomputeThreadLastTouched(threadId); objectives/touchpoints use threadId and threads table; fitbit routes and lib targetThreadId/target_thread_id; server registers threadRoutes; activities.integration.test -> threads.integration.test; objectives/touchpoints/life-areas/cors tests updated. mapThread includes deprecated category for response shape.
- **Files:** `apps/api/src/routes/threads.ts` (new), `threads.integration.test.ts`, deleted activities.ts and activities.integration.test.ts; mappers, recompute-last-touched, objectives, touchpoints, fitbit, fitbit-sync, server, cors.test, objectives/touchpoints/life-areas integration tests.
- **Validation:** `pnpm --filter @tldr/domain build`, `pnpm --filter @tldr/api typecheck`, `pnpm --filter @tldr/api test` pass. Integration: threads, objectives, touchpoints, life-areas, feedback, calendar pass; 2 fitbit 503 tests still fail when Fitbit env is set (pre-existing).
- **Next:** P19-T05 (Mobile: API client, types, hooks to Thread).

---

## Phase 19 — P19-T05 done (Mobile API, types, hooks)

- **Date:** 2026-02-19
- **Ticket:** P19-T05 (Mobile: API client, types, hooks to Thread)
- **Summary:** Mobile now uses threads API and thread terminology in API/hooks layer. New `lib/api/threads.ts` and `hooks/use-threads.ts`, `hooks/use-thread-detail.ts`. Types re-export Thread/ThreadState; request/response use threadId; deprecated Activity/ActivityState aliases in types. Life-areas hooks use useThreads/useActiveThreads/useShelfThreads. All screens and components switched to threads API and threadId; Fitbit targetThreadId; CreateTouchpointRequest.threadId; Touchpoint.threadId; weight-from-life-areas TouchpointForWeight.threadId. Removed `lib/api/activities.ts`, `hooks/use-activities.ts`, `hooks/use-activity-detail.ts`.
- **Files changed:** `apps/mobile/lib/api/types.ts`, `lib/api/threads.ts`, `lib/api/objectives.ts`, `lib/api/touchpoints.ts`, `lib/api/fitbit.ts`, `hooks/use-threads.ts`, `hooks/use-thread-detail.ts`, `hooks/use-objectives.ts`, `hooks/use-touchpoints.ts`, `hooks/use-life-areas.ts`, `hooks/use-fitbit.ts`, `hooks/use-fitbit-auto-sync.ts`, `app/(tabs)/index.tsx`, `app/thread/[id].tsx`, `app/life-area/[id].tsx`, `app/all-threads.tsx`, `components/CreateActivitySheet.tsx`, `EditActivitySheet.tsx`, `ActivityTransitions.tsx`, `ShelfActivityCard.tsx`, `FitbitSettingsCard.tsx`, `FocusList.tsx`, `ObjectiveList.tsx`, `lib/weight-from-life-areas.ts`, `lib/weight-from-life-areas.test.ts`. Deleted: `lib/api/activities.ts`, `hooks/use-activities.ts`, `hooks/use-activity-detail.ts`.
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass. `pnpm --filter @tldr/mobile test` — 66 tests pass.
- **Next:** P19-T06 (Mobile: component and helper renames — EditActivitySheet → EditThreadSheet, CreateActivitySheet → CreateThreadSheet, ActivityCard → ThreadCard, etc.; props/variables activity → thread).

---

## Phase 19 — P19-T06 done (Mobile component/helper renames)

- **Date:** 2026-02-19
- **Ticket:** P19-T06 (Mobile: components and helpers rename and content to Thread)
- **Summary:** activity-helpers → thread-helpers; ThreadCard, ShelfThreadCard, QuietThreadPromptCard, CreateThreadSheet, EditThreadSheet, CreateThreadFAB, ThreadTransitions. Props activity → thread. FitbitSettingsCard: "Choose thread", pendingThreadId. Old component files removed.
- **Files changed:** New: thread-helpers.ts, thread-helpers.test.ts, ThreadCard, ShelfThreadCard, QuietThreadPromptCard, CreateThreadSheet, EditThreadSheet, CreateThreadFAB, ThreadTransitions. Deleted old Activity* components and activity-helpers. Updated LifeAreaSection, ShelfLifeAreaSection, life-area/[id], thread/[id], index, shelf, FitbitSettingsCard, use-fitbit.
- **Validation:** Mobile typecheck and test (66) pass.
- **Next:** P19-T07 (Documentation and scripts to Thread).

---

## Phase 19 — P19-T07 done (Documentation and scripts)

- **Date:** 2026-02-19
- **Ticket:** P19-T07 (Documentation and scripts to Thread)
- **Summary:** DECISIONS.md ADR-0017 updated: internal naming is now Thread (API, DB, domain, code). PRODUCT_STATE.md, IMPLEMENTATION_PLAN.md: routes, entity name, data model (Thread, threadId). Docs: SlideUpSheet-ideal-pattern, feedback-by-feature, BottomSheet-component-plan, life-area-visualization* — EditThreadSheet/CreateThreadSheet, thread terminology. .cursor/rules (product-ux-agent, tech-lead-agent): Thread entity examples. scripts/capture-ux-screenshots.mjs: /all-threads, /thread/...
- **Files changed:** DECISIONS.md, PRODUCT_STATE.md, IMPLEMENTATION_PLAN.md, docs/SlideUpSheet-ideal-pattern.md, docs/feedback-by-feature.md, docs/BottomSheet-component-plan.md, docs/life-area-visualization-spec.md, docs/life-area-visualization-implementation-plan.md, .cursor/rules/product-ux-agent.mdc, .cursor/rules/tech-lead-agent.mdc, scripts/capture-ux-screenshots.mjs.
- **Validation:** Grep for "activity" in docs/rules finds migration plan, life-area "recent activity" (generic), and archive — entity is Thread.
- **Next:** Phase 19 complete. All tickets P19-T01 through P19-T07 done.

---

## Phase 20 — P20-T01 done (Remove life-area list from Overview)

- **Date:** 2026-02-20
- **Ticket:** P20-T01 — done
- **Summary:** Removed the life-area collapsible list from the Overview. Overview now shows header, This Week, What's Next, activity circle viz, then either "See All Threads" link (when threads exist) or empty state. Removed state/handlers only used by the list: expandedAreas, dismissedIds, handleToggleArea, handleQuickTouchFromPrompt, handleDismiss, handleNavigateToLifeArea. LifeAreaSection and QuietThreadPromptCard were not deleted (cleanup in P20-T07). PRODUCT_STATE.md Overview section updated.
- **Files changed:** `apps/mobile/app/(tabs)/index.tsx`, `PRODUCT_STATE.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass.
- **Contract/schema:** No OpenAPI or DB changes.
- **Next:** P20-T02 (All Threads: edit button, default Active filter, reconnect rhythm on card).

---

## Phase 20 — P20-T02 done (All Threads: edit, default Active, rhythm on card)

- **Date:** 2026-02-20
- **Ticket:** P20-T02 — done
- **Summary:** All Threads: (1) Edit button (pencil) below status chip on each card opens EditThreadSheet; (2) default status filter set to "Active" instead of "All"; (3) card layout: name/recency left, status chip + reconnect rhythm + edit right.
- **Files changed:** `apps/mobile/app/all-threads.tsx`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass.
- **Next:** P20-T03 (GET /objectives optional status=open — contract + API).

---

## Phase 20 — P20-T03 done (GET /objectives status=open)

- **Date:** 2026-02-20
- **Ticket:** P20-T03 — done
- **Summary:** OpenAPI GET /objectives now has optional query param `status` (open | completed | archived). API filters by status when present; omitted = all statuses. Integration test added for status=open.
- **Files changed:** `packages/contracts/openapi.yaml`, `apps/api/src/routes/objectives.ts`, `apps/api/src/routes/objectives.integration.test.ts`
- **Validation:** `pnpm --filter @tldr/contracts validate`, `pnpm --filter @tldr/api typecheck`, `pnpm --filter @tldr/api test`, objectives integration tests — pass.
- **Next:** P20-T04 (Objective target + sortOrder: contract, domain, DB, API).

---

## Phase 20 — P20-T04 done (Objective target + sortOrder)

- **Date:** 2026-02-20
- **Ticket:** P20-T04 — done
- **Summary:** Optional `target` (free text, max 500) and `sortOrder` (integer) on objectives. Contract, domain (types + validateObjectiveTarget), DB migration (objectives.target, objectives.sort_order), API POST/PATCH and list; list ordered by sort_order asc nulls last, created_at desc. Reorder via PATCH sortOrder.
- **Files changed:** `packages/domain/src/types.ts`, `validation.ts`, `validation.test.ts`, `packages/contracts/openapi.yaml`, `apps/api/supabase/migrations/20260220100000_objectives_target_sort_order.sql`, `apps/api/src/lib/mappers.ts`, `apps/api/src/routes/objectives.ts`, `objectives.integration.test.ts`
- **Validation:** Domain typecheck/test, contracts validate, API typecheck/test, db:migrate, objectives integration (16 tests) — pass.
- **Migration:** Forward-only; existing rows get null target/sort_order.
- **Next:** P20-T05 (Mobile: useOpenObjectives, Objectives screen, Overview link).

---

## Phase 20 — P20-T05 done (Mobile: useOpenObjectives, Objectives screen, Overview link)

- **Date:** 2026-02-20
- **Ticket:** P20-T05 — done
- **Summary:** useOpenObjectives() fetches GET /objectives?status=open&limit=100; Objectives screen at /objectives shows open objectives grouped by thread (label, thread name, optional target), tap → thread detail; empty state; Overview shows "N open objective(s)" link when count > 0, navigates to Objectives. Mutations invalidate open objectives key.
- **Files changed:** `apps/mobile/lib/api/objectives.ts`, `apps/mobile/hooks/use-objectives.ts`, `apps/mobile/app/objectives.tsx` (new), `apps/mobile/app/_layout.tsx`, `apps/mobile/app/(tabs)/index.tsx`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass.
- **Next:** P20-T06 (Mobile: thread detail — objective target edit and reorder).

---

## Phase 20 — P20-T06 done (Thread detail: objective target + reorder)

- **Date:** 2026-02-20
- **Ticket:** P20-T06 — done
- **Summary:** Thread detail: (1) Objective target editable in ObjectiveActionSheet (optional target field, save via PATCH); FocusItem shows target below label; (2) Open objectives reorderable via up/down buttons; swap sortOrder with prev/next and PATCH both; (3) New objectives get sortOrder at end of list. useUpdateObjective optimistic update includes target and sortOrder.
- **Files changed:** `apps/mobile/lib/api/types.ts`, `apps/mobile/hooks/use-objectives.ts`, `apps/mobile/components/ObjectiveActionSheet.tsx`, `FocusItem.tsx`, `FocusList.tsx`, `apps/mobile/app/thread/[id].tsx`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass.
- **Next:** P20-T07 (Cleanup unused Overview list components).

---

## Phase 20 — P20-T07 done (Cleanup unused Overview list components)

- **Date:** 2026-02-20
- **Ticket:** P20-T07 — done
- **Summary:** Removed `LifeAreaSection.tsx` and `QuietThreadPromptCard.tsx` (no remaining imports). Updated PRODUCT_STATE.md UI components table: removed LifeAreaSection and QuietThreadPromptCard; corrected ThreadCard, ShelfThreadCard, CreateThreadSheet. All-threads comment updated.
- **Files changed:** Deleted `apps/mobile/components/LifeAreaSection.tsx`, `QuietThreadPromptCard.tsx`; updated `PRODUCT_STATE.md`, `apps/mobile/app/all-threads.tsx`.
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass; grep finds no imports of removed components.
- **Next:** Phase 20 complete. All tickets P20-T01 through P20-T07 done.

---

## Handoff — 2026-03-01 (Light) — Phase 21 complete

- **Tickets:** P21-T01 — done; P21-T02 — done
- **Summary:** Log Touch with date/time: (1) Thread Detail primary zone now has Quick touch (one tap, current time, no note) and Log (opens bottom sheet with date, time, note; default now, focus on note; save creates touchpoint). EditTouchpointSheet extended for create mode (touchpoint=null, threadId, onCreate). (2) Shelf cards: Quick touch (one tap) + Log (opens same Log touch sheet for that thread). No API/contract changes; POST /touchpoints already accepts timestamp.
- **Files changed:** `apps/mobile/components/EditTouchpointSheet.tsx`, `apps/mobile/app/thread/[id].tsx`, `apps/mobile/app/(tabs)/shelf.tsx`, `apps/mobile/components/ShelfLifeAreaSection.tsx`, `apps/mobile/components/ShelfThreadCard.tsx`, `TASKS.md`, `PRODUCT_STATE.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck`, `pnpm --filter @tldr/mobile test` — pass
- **Next:** Phase 21 complete. No further tickets in phase; next phase in TASKS.md when added.

---

