# MVP Task Board (Agent-Ready)

This board is phase-first for clarity, with package ownership tags to keep future parallelization safe.

**Full workflow focused read:** Read Status legend; find the **current phase** (first phase with a `todo`) and read that phase in full; read next phase header + first 1–2 tickets. For done phases, read only phase header and ticket IDs—skip deliverables/acceptance criteria. See `AGENT_WORKFLOW_TIERS.md`.

## Status Legend

- `todo`: not started
- `in_progress`: currently being worked
- `blocked`: waiting on dependency/decision
- `done`: complete and verified

**Archived phases (1–17)** are in **TASKS_ARCHIVE.md**. That file is for history only; agents should not load it when working on current tasks. It is listed in `.cursorindexingignore`.

## Phase 18 - Life Area Colors First-Class

**Scope:** Default 10-color palette (ordered for distinguishability), enforced color on life areas, "next available" assignment on create, life area settings with color picker + hex + palette, and migration reset. Not backwards compatible (beta, single user).

### P18-T01 - Default palette: 10 distinct colors, ordered for distinguishability

- Status: `done`
- Tags: `apps/mobile`, `design`, `life-areas`
- Depends on: none
- Deliverables:
  - Replace current 8-color `LifeAreaColors` with a palette of exactly 10 colors, each visually distinct (no near-duplicates).
  - Order the list so that colors at the **front** are maximally distinguishable from each other; similar hues sit toward the **end**. Assignment will consume from the front first so the first N life areas get the most distinguishable colors.
  - Document in code (or constants) that ordering is intentional for "choose from front" behavior.
- Acceptance criteria:
  - `LifeAreaColors` has 10 entries; each has `name`, `accent`, `tint` (or equivalent) and is usable for section headers / borders.
  - Order is justified for distinguishability (e.g. no two adjacent entries that are hard to tell apart).
  - All existing usages of `LifeAreaColors` (overview, all-threads, thread detail, life area detail, chart filter, create/edit activity, etc.) still work with the new array (no hardcoded indices that assume 8).

### P18-T02 - Migration: life_areas.color NOT NULL and reset existing to palette order

- Status: `done`
- Tags: `apps/api`, `database`, `supabase`
- Depends on: P18-T01
- Deliverables:
  - New migration that: (1) Backfills every existing `life_areas` row: set `color` to a value from the new 10-color palette in order (first row gets palette[0], second palette[1], … 10th palette[9], 11th palette[0], etc.). Order rows by `sort_order` nulls last, then `name`, then `id` for determinism. (2) Adds a NOT NULL constraint (or equivalent) on `life_areas.color` with a default of the first palette name so new rows always have a color.
  - Migration is forward-only; no backwards compatibility required.
- Acceptance criteria:
  - After migration, every row in `life_areas` has a non-null `color` that is one of the 10 palette names.
  - New inserts without `color` get the default (first palette name) if applicable.
  - `pnpm --filter @tldr/api db:migrate` runs successfully; existing life areas have colors assigned in the stated order.

### P18-T03 - Domain + API: validate color as palette name or hex; "next available" on create

- Status: `done`
- Tags: `packages/domain`, `apps/api`, `contracts`
- Depends on: P18-T01, P18-T02
- Deliverables:
  - **Domain:** Extend `validateLifeAreaColor` to accept either (a) one of the 10 palette names (case-sensitive or defined list), or (b) a hex string (`#RRGGBB` or `#RGB`). Reject invalid strings. Keep max length suitable for hex (e.g. 7) or allow 50 and validate format.
  - **API:** On POST /life-areas, when request body does not provide `color` (or it is empty): compute "next available" color. Next available = first palette color (in palette order) that is **not** currently used by any other life area for this user; if all 10 are used, assign the first palette color again. Do not base this on count of life areas (deleted areas free up that color for reuse).
  - **Contract:** Update OpenAPI so LifeArea and CreateLifeAreaRequest document that `color` may be a palette name or a hex string; PATCH schema if added.
- Acceptance criteria:
  - Creating a life area without `color` assigns the next available palette color (by usage, not by count).
  - Creating with a valid palette name or valid hex stores that value.
  - Invalid color format is rejected with 400 and clear error.
  - Domain tests cover palette name, hex, invalid, and empty/optional; API integration test covers next-available assignment and reuse after delete.

### P18-T04 - PATCH /life-areas/:id and mobile client for name + color

- Status: `done`
- Tags: `packages/contracts`, `apps/api`, `apps/mobile`
- Depends on: P18-T03
- Deliverables:
  - **Contract:** Add PATCH /life-areas/{lifeAreaId} with optional body: `name`, `color`. Same validation as create for both.
  - **API:** Implement PATCH handler: update only provided fields; validate with domain; return updated life area.
  - **Mobile:** API client `updateLifeArea(id, { name?, color? })` and hook (e.g. `useUpdateLifeArea`) that invalidates life area list and detail on success.
- Acceptance criteria:
  - PATCH updates only sent fields; color accepts palette name or hex per validation.
  - Mobile can call update and see changes reflected after invalidation.
  - Contract validates; API integration test for PATCH (name only, color only, both, invalid color).

### P18-T05 - Life area settings screen/sheet: name + color (picker, hex, palette)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `life-areas`
- Depends on: P18-T04
- Deliverables:
  - **Entry point:** From Life Area Detail screen, add a "Settings" or "Edit" entry (e.g. header button or menu) that opens a settings surface (screen or bottom sheet) for that life area.
  - **Fields:** Editable name (existing or new input); color editor with: (1) Color picker UI (native or library) and (2) Hex text input. Picker and hex input stay in sync (changing one updates the other).
  - **Palette strip:** Show all 10 app palette colors. Palette entries that are **already used by another life area** (different id, same palette name) are displayed greyed out but still selectable. Tapping a palette entry sets color to that palette name (and updates picker/hex to that accent for display).
  - **Warnings:** (1) If the user selects a custom (or palette) color that is too light for readable contrast on the app's normal surface/background, show a warning (e.g. "This color may be hard to read on light backgrounds"). (2) If the user selects a palette color that is already used by another life area, show a warning: e.g. "[Other Life Area Name] is also set to this color."
  - Save/cancel; on save, call PATCH with name and color; close and invalidate so detail screen reflects new values.
- Acceptance criteria:
  - User can open life area settings from the life area detail screen.
  - User can change name and color. Color can be set via picker, hex input, or palette; all stay in sync.
  - Too-light color shows a contrast warning; selecting a palette color already used by another area shows the "also set to this color" warning. Warnings are non-blocking (user can still save).
  - Saved name and color persist and are visible on detail screen and everywhere life area color is used.

### P18-T06 - Resolve and display custom (hex) color across the app

- Status: `done`
- Tags: `apps/mobile`, `life-areas`, `data`
- Depends on: P18-T04, P18-T05
- Deliverables:
  - **Resolve logic:** In `resolveLifeAreaColor(lifeArea)`: if `lifeArea.color` is a hex string (e.g. matches `#RRGGBB` or `#RGB`), return a `LifeAreaColor`-like object with that hex as `accent` and a derived light `tint` (e.g. lighten or fixed opacity overlay) so cards/headers can still show a tint. If palette name, resolve from `LifeAreaColors` as today.
  - **Types:** Ensure `LifeAreaColor` or a union type allows either palette entry or `{ accent: string, tint: string }` for custom hex so all consumers (LifeAreaSection, thread detail badge, chart filter, etc.) work without branch hell.
  - **Consistency:** Every place that shows life area color (overview sections, all-threads, thread detail, life area detail, chart filter sheet, create/edit activity life area list) uses the same resolve function so custom hex is displayed everywhere.
- Acceptance criteria:
  - Life area with `color` set to a hex value displays that color (accent + tint) in overview, all-threads, thread detail, life area detail, chart filter, and create/edit activity.
  - Life area with palette name unchanged from current behavior.
  - No regressions: existing palette-based areas still render correctly.

### P18-T07 - Life area detail bubble colors stable (optional cleanup)

- Status: `done`
- Tags: `apps/mobile`, `life-areas`
- Depends on: P18-T06
- Deliverables:
  - On the Life Area Detail screen, the per-activity bubble visualization currently uses `activitiesToWeights` which assigns color by array index. Change to a stable assignment (e.g. use life area's resolved color for the whole area, or per-activity color derived from activity id/name) so adding/removing threads in that area does not reshuffle bubble colors.
- Acceptance criteria:
  - Bubbles on life area detail use a stable color strategy (no index-based reassignment when list order or length changes).
  - Optional: if the design is "one color per area" on that screen, all bubbles in the area can share the area color; otherwise document the chosen stable rule.

### P18-T08 - Palette preview screen (route only, no in-app links)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `life-areas`
- Depends on: P18-T01
- Deliverables:
  - A screen that displays all 10 LifeAreaColors (e.g. each as a swatch with palette name and accent hex).
  - Screen is reachable at a dedicated route (e.g. `/palette` or `/life-area-palette`). No links or buttons elsewhere in the app point to it; the route alone is for direct navigation or deep link.
- Acceptance criteria:
  - Navigating to the route shows the full palette with enough context (name, accent value) to evaluate the colors.
  - No in-app navigation to this screen is required.

---

**Phase 18 – Evaluation (issues, holes, decisions)**

- **Next available when all 10 used:** You said assignment should not be based on count (so we use "which palette names are already used"). If all 10 names are in use, we need a rule. AC assumes: assign first palette color again (reuse). If you prefer "require custom color when no palette free", say so and we can change the AC.
- **Contrast warning threshold:** "Too light for readability" needs a concrete rule. AC leaves it to implementer (e.g. relative luminance > 0.7 on white, or WCAG contrast ratio). If you have a preferred threshold, add it to P18-T05.
- **Life area settings entry:** There is no existing "edit life area" UI; only create (from CreateActivitySheet/EditActivitySheet when adding a new area name). Phase adds settings from Life Area Detail screen; no other entry point is specified. If you want settings also from All Threads (e.g. long-press area header), that would be a separate AC.
- **Custom color storage:** Single `color` column holds either a palette name or a hex string. No separate column; validation and `resolveLifeAreaColor` branch on format. If we ever need to distinguish "user chose palette X" vs "user chose custom hex that happens to match X", we'd need a second field; not in scope for this phase.
- **Greyed-out palette chips:** "Ones that are already used greyed out but still selectable" is clear. Warning when selecting a used palette color is in P18-T05; no conflict.
- **Migration ordering:** "In order of the app color palette" is interpreted as: order existing life areas by `sort_order` nulls last, then `name`, then `id`; assign palette[0], palette[1], … palette[9], palette[0], … so every row gets a deterministic palette name. Confirmed in P18-T02.
- **PATCH and create idempotency:** Today POST is idempotent by name (returns existing). With "next available" only when color is omitted, we don't change that: if client sends a color, we use it; if not, server assigns next available. No conflict.
- **Backwards compatibility:** You said we don't need it. Migration can set NOT NULL and reset all colors; existing palette names that aren't in the new 10 need handling—migration reassigns everyone from the new palette in order, so no legacy palette names remain. Good.
- **Possible hole – sort_order in migration:** If two life areas have the same sort_order and same name (unlikely), ordering by id ensures determinism. Covered.
- **Possible hole – hex in URL/API:** Contract and validation should allow hex (e.g. maxLength 7 or 9 for #RRGGBB or #RRGGBBAA). Current LIMITS.lifeAreaColor.max is 50; hex fits. Validation must allow only [0-9a-fA-F] and leading # for hex branch. In P18-T03.
- **Decision recorded:** Reuse first palette color when all 10 are used; contrast threshold and settings surface type left to implementer unless you specify.

## Phase 19 - Activity → Thread naming migration

**Scope:** Full migration from "Activity" to "Thread" in DB tables/columns, API paths/schemas, domain types, mobile code (variables, functions, filenames), and documentation. Aligns internal naming with user-facing "Thread" (ADR-0017).

**Clarification:** Only the *internal* entity (Activity) is renamed. Do not change external/third-party terminology (e.g. Fitbit API "activity" for workout type, Fitbit endpoint/param names). Our field that points to our entity (e.g. Fitbit `targetActivityId`) does get renamed to `targetThreadId`.

**Backwards compatibility:** None required. Beta, single user; migration can be required. Do not support old `/activities` paths, old DB table/column names, or old request/response field names.

**Reference:** Detailed inventory and execution order in `docs/activity-to-thread-migration-plan.md`.

**Pre-phase decisions (no open questions):**
- **OpenAPI example IDs:** Change `act_123`-style example IDs to `thr_123` for consistency (P19-T01).
- **getFitbitDisplayActivityName:** Do not rename; it refers to Fitbit's workout concept. Skip optional rename to `getFitbitDisplayWorkoutName` (P19-T02).
- **DB index names:** Rename all indexes to use `thread`/`threads`/`thread_id` in the same migration (P19-T03) for consistency with table/column renames.

### P19-T01 - OpenAPI contract: paths, tags, schemas, parameters to Thread

- Status: `done`
- Tags: `packages/contracts`
- Depends on: none
- Deliverables:
  - **Paths:** `/activities` → `/threads`, `/activities/{activityId}` → `/threads/{threadId}`, `/activities/{activityId}/transitions` → `/threads/{threadId}/transitions`.
  - **Tag:** `Activities` → `Threads`.
  - **Schemas:** `Activity` → `Thread`, `ActivityState` → `ThreadState`, `ActivityResponse` → `ThreadResponse`, `ActivityListResponse` → `ThreadListResponse`, `CreateActivityRequest` → `CreateThreadRequest`, `UpdateActivityRequest` → `UpdateThreadRequest`, `TransitionActivityRequest` → `TransitionThreadRequest`; parameter `ActivityId` → `ThreadId`.
  - **Properties:** All `activityId` in request/response schemas (objectives, touchpoints, path params) → `threadId`; Fitbit `targetActivityId` → `targetThreadId`.
  - **Descriptions/examples:** Update summary and example text from "activity" to "thread" where referring to the entity; change example IDs (e.g. `act_123` → `thr_123`).
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes.
  - No remaining public `Activity`/`activityId` in paths or component schemas for this entity; Fitbit target uses `targetThreadId`.

### P19-T02 - Domain: types, validators, lifecycle to Thread

- Status: `done`
- Tags: `packages/domain`
- Depends on: none
- Deliverables:
  - **Types:** `Activity` → `Thread`, `ActivityState` → `ThreadState`; `Objective.activityId` → `threadId`, `Touchpoint.activityId` → `threadId`.
  - **Validation:** `LIMITS.activityName` → `LIMITS.threadName`, `validateActivityName` → `validateThreadName`.
  - **Lifecycle:** `ACTIVITY_TRANSITIONS` → `THREAD_TRANSITIONS`, `canTransitionActivityState` → `canTransitionThreadState`, `assertValidActivityTransition` → `assertValidThreadTransition`; error message "Invalid activity transition" → "Invalid thread transition".
  - **Do not rename** `getFitbitDisplayActivityName` in fitbit.ts — it refers to Fitbit's workout "activity", not our entity.
- Acceptance criteria:
  - `pnpm --filter @tldr/domain typecheck` and `pnpm --filter @tldr/domain test` pass.
  - All domain exports use Thread/threadId naming for the core entity.

### P19-T03 - DB migration: tables, enum, columns, triggers, RLS to Thread

- Status: `done`
- Tags: `apps/api`, `database`, `supabase`
- Depends on: P19-T02 (domain types used by API; migration can be written in parallel but applied after contract/domain for consistency)
- Deliverables:
  - One forward-only migration: rename enum `activity_state` → `thread_state`; table `activities` → `threads`, `activity_state_transitions` → `thread_state_transitions`; columns `activity_id` → `thread_id` in objectives, touchpoints, thread_state_transitions; `fitbit_integrations.target_activity_id` → `target_thread_id`.
  - Rename indexes to use `thread`/`threads`/`thread_id` (e.g. `idx_threads_user_state`, `idx_objectives_thread`, `idx_thread_transitions_*`). Update triggers, RLS policies, and `enforce_child_user_match()` (reference `threads`, `thread_id`; error "thread % does not exist"). Touchpoint edit trigger message for immutable `thread_id`.
  - **Seed:** Update `seed.sql` to use `threads` table and `thread_id` columns so `db:reset` works.
  - Document migration strategy in handoff (additive rename approach; no backwards compatibility).
- Acceptance criteria:
  - `pnpm --filter @tldr/api db:migrate` runs successfully on a DB that had previous migrations.
  - All FKs, triggers, and RLS reference `threads`/`thread_id`/`thread_state`; no remaining `activities` or `activity_id` in schema.

### P19-T04 - API routes, mappers, fitbit, recompute to Thread

- Status: `done`
- Tags: `apps/api`
- Depends on: P19-T01, P19-T02, P19-T03
- Deliverables:
  - **Routes:** `routes/activities.ts` → `threads.ts`; register under `/threads`; path params and handlers use `threadId`/thread.
  - **Mappers:** Map DB `thread_id` (and thread table) to API response shapes.
  - **Recompute:** `recompute-last-touched.ts` (and any exported name) uses threads table and `thread_id`.
  - **Fitbit:** Routes and lib use `target_thread_id`/`targetThreadId`; fitbit-sync and fitbit.ts updated.
  - **Server:** Register `threadRoutes` instead of `activityRoutes`.
  - **Integration tests:** activities.integration.test → threads.integration.test; all other integration tests that call `/activities` or use `activityId` updated to `/threads` and `threadId`.
  - **Error/log messages:** Any API error or log message that mentions the entity (e.g. "activity not found") updated to "thread".
- Acceptance criteria:
  - `pnpm --filter @tldr/api typecheck` and `pnpm --filter @tldr/api test` pass.
  - No references to `/activities` or `activityId` in API code or tests for our entity. Fitbit external API calls/params (e.g. workout "activity" type) remain unchanged.

### P19-T05 - Mobile: API client, types, hooks to Thread

- Status: `done`
- Tags: `apps/mobile`
- Depends on: P19-T01, P19-T02, P19-T04
- Deliverables:
  - **Client:** `lib/api/activities.ts` → `threads.ts`; endpoints `/threads`, `threadId` in paths/bodies.
  - **Types:** `lib/api/types.ts` (or equivalent) re-export Thread/ThreadState from domain; response/request types renamed to Thread* and use `threadId`; align with OpenAPI.
  - **Hooks:** `use-activities.ts` → `use-threads.ts`, `use-activity-detail.ts` → `use-thread-detail.ts`; params and return shapes use thread/threadId.
- Acceptance criteria:
  - Mobile typecheck passes; no remaining `activities` API or `activityId` in hooks/API layer for this entity.

### P19-T06 - Mobile: components and helpers rename and content to Thread

- Status: `done`
- Tags: `apps/mobile`
- Depends on: P19-T05
- Deliverables:
  - **Rename files:** EditActivitySheet → EditThreadSheet, CreateActivitySheet → CreateThreadSheet, ActivityCard → ThreadCard, ShelfActivityCard → ShelfThreadCard, QuietActivityPromptCard → QuietThreadPromptCard, CreateActivityFAB → CreateThreadFAB, ActivityTransitions → ThreadTransitions; activity-helpers → thread-helpers (and test file).
  - **Content:** Props/variables (e.g. `activity` → `thread`, `activityId` → `threadId`) and imports updated across all components and screens that use them.
  - **Fitbit UI:** FitbitSettingsCard, use-fitbit, use-fitbit-auto-sync, api/fitbit: `targetActivityId` → `targetThreadId`; user-facing copy "target activity" → "target thread" where applicable.
- Acceptance criteria:
  - All screens (thread detail, all-threads, life-area detail, shelf, overview) and FAB/sheets use new component names and thread/threadId naming; no broken imports or references.

### P19-T07 - Documentation and scripts to Thread

- Status: `done`
- Tags: `docs`, `scripts`
- Depends on: P19-T06
- Deliverables:
  - **DECISIONS.md:** Update ADR-0017 to state internal naming is now Thread (API, DB, domain, code).
  - **PRODUCT_STATE.md, ARCHITECTURE.md, IMPLEMENTATION_PLAN.md:** API paths and entity name from Activity to Thread.
  - **AGENT_HANDOFF.md:** Terminology and file paths updated.
  - **docs/:** SlideUpSheet-ideal-pattern, prompt-align-sheets, life-area-visualization*, BottomSheet-component-plan, feedback-by-feature — EditActivitySheet/CreateActivitySheet and "activity" (entity) → EditThreadSheet/CreateThreadSheet and "thread".
  - **.cursor/rules:** Product/UX and tech-lead agent rules: example "Activity" entity → "Thread".
  - **scripts/capture-ux-screenshots.mjs:** URL `/activity/...` → `/thread/...` if applicable.
- Acceptance criteria:
  - Grep for "activity" in docs and rules finds only Fitbit/workout or generic English usage, not our entity; screenshot script uses thread route.

---

**Phase 19 – Evaluation**

- **Order:** Contract (T01) and domain (T02) can start in parallel; DB (T03) and API (T04) depend on them; mobile (T05–T06) and docs (T07) follow. Execute T01 → T02 → T03 → T04 → T05 → T06 → T07 for a single-agent flow.
- **Seed data:** Update `seed.sql` in the same migration or a follow-up so inserts use `threads` and `thread_id`; covered in T03 scope.

## Workflow Rules for Agents

- Start only one ticket at a time in sequential mode.
- Update ticket status as soon as work starts/pauses/completes.
- If blocked, set status to `blocked` and write the blocker clearly.
- **Human-manual tickets**: Agents should skip these. They are tracked here for sequencing visibility but are executed by the human developer.
- At completion, attach:
  - files changed
  - tests run
  - known follow-ups (if any)

