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

## Phase 20 - Overview simplification, All Threads enhancements, Objectives visibility

**Scope:**

- **Part 1:** Remove the life-area collapsible list from the Overview. Keep header, This Week, What's Next, activity circle viz, and "See All Threads" link (plus empty state when no threads). No deletion of components yet.
- **Part 2:** All Threads screen: (1) Edit button on each thread card (below status chip) that opens thread settings (EditThreadSheet). (2) Default status filter chip set to "Active" instead of "All". (3) Card layout: move reconnect rhythm to the right side of the card, under the status chip.
- **Part 3:** Objectives visibility and light improvements: (1) GET /objectives optional `status=open` query param. (2) Optional `target` (free text) and `sortOrder` (manual reorder) on objectives — contract, domain, DB, API. (3) Mobile: open-objectives hook, "Objectives" screen (open objectives grouped by thread; row shows label + thread name + optional target; tap → thread detail; empty state). (4) Overview: one line/link "N open objectives" → Objectives screen. (5) Thread detail: edit objective target, reorder open objectives (drag or up/down).
- **Part 4:** Cleanup: remove unused components (LifeAreaSection, QuietActivityPromptCard, etc.) and update PRODUCT_STATE.md.

**Reference:** Plan in `.cursor/plans/overview_simplification_and_objectives_visibility_5daea92c.plan.md`.

### P20-T01 - Remove life-area list from Overview

- Status: `done`
- Tags: `apps/mobile`, `overview`
- Depends on: none
- Deliverables:
  - In [apps/mobile/app/(tabs)/index.tsx](apps/mobile/app/(tabs)/index.tsx): Remove the block that maps over `areas` and renders `LifeAreaSection`. Keep the "See All Threads" link below the viz when `allThreads.length > 0`; keep existing `EmptyView` when `allThreads.length === 0`.
  - Remove state and handlers only used by the list: `expandedAreas`, `dismissedIds`, `handleToggleArea`, `handleQuickTouchFromPrompt`, `handleDismiss`, `handleNavigateToLifeArea`. Keep `useActiveThreadsByLifeArea` (or equivalent) for This Week, What's Next, viz, and the link; only remove rendering of life-area sections.
  - Do not delete `LifeAreaSection` or `QuietActivityPromptCard` components in this task (cleanup in P20-T07).
  - Update PRODUCT_STATE.md Overview section: no life-area sections; "See All Threads" is the only way to the full list from Overview.
- Acceptance criteria:
  - Overview shows header, This Week, What's Next, activity circle viz, then either "See All Threads" link (when threads exist) or empty state (when none). No collapsible life-area list.
  - Typecheck and relevant tests pass. PRODUCT_STATE.md reflects new layout.

### P20-T02 - All Threads: edit button, default Active filter, reconnect rhythm on card

- Status: `done`
- Tags: `apps/mobile`, `all-threads`
- Depends on: none
- Deliverables:
  - **Edit button:** On each thread card on the All Threads screen, add an edit/settings control below the status chip that opens the same EditThreadSheet as from thread detail (thread name, life area, reconnect rhythm, state transitions, delete). Enables configuring threads without opening each one.
  - **Default filter:** Set the initial selected status filter chip to "Active" instead of "All". User can still switch to All, Ideas, Completed, Archived.
  - **Card layout:** Move reconnect rhythm (e.g. "Every few days", "Weekly") to the right side of the card, under the status chip, so name/area and state/rhythm are clearly grouped.
- Acceptance criteria:
  - Tapping edit on a card opens EditThreadSheet; changes persist and list updates.
  - On first load, "Active" filter is selected and only active threads shown until user changes filter.
  - Reconnect rhythm appears on the right under the status chip on each card.

### P20-T03 - GET /objectives optional status query param (contract + API)

- Status: `done`
- Tags: `packages/contracts`, `apps/api`, `objectives`
- Depends on: none
- Deliverables:
  - **Contract:** In OpenAPI, add optional query parameter `status` to GET /objectives (e.g. `status: open | completed | archived` or single value). Document that when omitted, all statuses are returned; when `status=open`, only open objectives returned.
  - **API:** Implement filter in GET /objectives handler: when `status` is present, filter by that status; when omitted, keep current behavior (all objectives). Backward compatible.
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes.
  - GET /objectives and GET /objectives?threadId=X unchanged when status omitted. GET /objectives?status=open returns only open objectives. API integration test covers status filter.

### P20-T04 - Objective target (free text) + sortOrder (contract, domain, DB, API)

- Status: `done`
- Tags: `packages/contracts`, `packages/domain`, `apps/api`, `database`, `objectives`
- Depends on: none
- Deliverables:
  - **Contract:** Add optional `target` (string, free text) and `sortOrder` (integer) to Objective schema; add to CreateObjectiveRequest and UpdateObjectiveRequest (PATCH) where applicable. Document that target is optional user-defined text (e.g. "by end of month"); sortOrder is for manual reorder within a thread.
  - **Domain:** Extend objective types/validators for `target` (optional string, max length reasonable) and `sortOrder` (optional integer). No business rule beyond validation.
  - **DB:** Migration adding `objectives.target` (text, nullable) and `objectives.sort_order` (integer, nullable). Existing rows get null/zero or deterministic order; new objectives can receive next sortOrder per thread if needed.
  - **API:** POST and PATCH objectives accept and persist `target` and `sortOrder`; list returns them. PATCH supports reorder (e.g. send updated sortOrder for one or more objectives). Define convention for "move up/down" or "set order" (e.g. client sends full ordered list of ids or per-objective sortOrder).
- Acceptance criteria:
  - Contract validates; domain typecheck and tests pass; migration runs; API CRUD and list return target and sortOrder; reorder via PATCH works. Integration tests for create/update with target and sortOrder.

### P20-T05 - Mobile: useOpenObjectives hook, Objectives screen, Overview link

- Status: `done`
- Tags: `apps/mobile`, `objectives`, `ui`
- Depends on: P20-T03
- Deliverables:
  - **Hook:** Add `useOpenObjectives()` (or equivalent) that calls GET /objectives with `status=open` and sufficient limit, returning objectives with thread (and if available life area) info for display. Handle loading and empty states.
  - **Objectives screen:** New screen at a route such as `app/objectives.tsx` (or `app/focus.tsx`), title **"Objectives"**. List open objectives grouped by thread; each row shows objective label, thread name, and optional target if present. Tap row → navigate to that thread's detail. Empty state: "No open objectives — add some from a thread when you're ready."
  - **Overview:** Add one line/link (e.g. "N open objectives" or "Open objectives (N)") that navigates to the Objectives screen. Place below What's Next or below the viz. Only show when there is at least one open objective (or always show with count 0; product choice — prefer show when count > 0, hide or show "0" when none).
- Acceptance criteria:
  - Opening Objectives screen shows open objectives grouped by thread; tap goes to thread detail. Overview link shows count and navigates to Objectives. Empty state and loading state handled. Screen title is "Objectives".

### P20-T06 - Mobile: thread detail — objective target edit and reorder

- Status: `done`
- Tags: `apps/mobile`, `objectives`, `ui`
- Depends on: P20-T04
- Deliverables:
  - **Target:** In thread detail, allow editing the optional `target` on each objective (e.g. in the objective action sheet or inline). Save via PATCH; optimistic update and rollback on failure.
  - **Reorder:** Allow manual reorder of open objectives within the thread (e.g. drag handle and drag, or up/down buttons). Persist order via PATCH (sortOrder). New objectives get a sortOrder that places them in a consistent position (e.g. end of list for now; no app setting for top vs bottom in this task).
- Acceptance criteria:
  - User can set/edit target on an objective and see it persist. User can reorder open objectives and order persists across reload. Completed/archived objectives are not reorderable (or are in a separate section and order is independent).

### P20-T07 - Cleanup unused Overview list components

- Status: `done`
- Tags: `apps/mobile`, `cleanup`
- Depends on: P20-T01
- Deliverables:
  - Confirm no remaining references to `LifeAreaSection`, `QuietActivityPromptCard`, and any thread-card or prompt components used only by the removed Overview list. Delete those components and any styles/utils used only by them.
  - Update PRODUCT_STATE.md UI components table: remove or update entries for deleted components.
- Acceptance criteria:
  - Grep finds no imports or usage of the removed components. Build and typecheck pass. PRODUCT_STATE.md is accurate.

---

**Phase 20 – Execution order**

- **Suggested order:** P20-T01 → P20-T02 (Overview and All Threads can be same or back-to-back). P20-T03 and P20-T04 can be done in parallel (status param vs target+sortOrder). Then P20-T05 (depends on T03), P20-T06 (depends on T04), then P20-T07 (depends on T01).

## Phase 21 - Log Touch with Date/Time (Primary Zone Redesign)

**Scope:** Replace the always-visible touch form on Thread Detail with Quick touch + Log (sheet). Log opens a sheet with date, time, and note (same UX as Edit Touchpoint), default now, focus on note. Shelf "Log Touch" opens the same sheet. Users can set when a touch happened at log time without logging then editing.

**Reference:** PRD addendum "Log Touch with Date/Time (Thread Detail + Shelf)" in prd.md.

### P21-T01 - Thread Detail: Quick touch + Log sheet (replace AddTouchpointForm)

- Status: `done`
- Tags: `apps/mobile`, `touchpoints`, `ui`
- Depends on: none
- Deliverables:
  - Remove the inline AddTouchpointForm from Thread Detail primary zone. Replace with a prominent **Quick touch** button (one tap creates touchpoint with current time, no note) and a **Log** control (e.g. secondary button or text link) that opens a "Log touch" bottom sheet.
  - **Log touch sheet:** Same fields as EditTouchpointSheet — date, time, note. Default date and time to now. Focus (or initial focus) on the note input. Note is optional; allow save with empty note. Save creates a touchpoint via POST /touchpoints with the chosen timestamp and note (API already accepts timestamp per contract). Cancel closes without creating.
  - Reuse EditTouchpointSheet layout and date/time picker behavior, either by extending it for "create" mode (no existing touchpoint) or by introducing a shared LogTouchpointSheet that shares the same form UI. Create mode has no "Remove from timeline"; only Save and Cancel.
  - Ensure primary zone clearly emphasizes Quick touch; Log is secondary. Optimistic update and rollback on create failure.
- Acceptance criteria:
  - Thread Detail shows Quick touch (primary) and Log (secondary). No always-visible note input.
  - Tapping Log opens a sheet with date, time, note; default now; focus on note; empty note allowed; save creates touchpoint with chosen timestamp.
  - Quick touch still creates a touchpoint with current time and no note in one tap. Typecheck and tests pass.

### P21-T02 - Shelf: Log Touch opens same Log touch sheet

- Status: `done`
- Tags: `apps/mobile`, `touchpoints`, `shelf`
- Depends on: P21-T01
- Deliverables:
  - On Shelf thread cards, change "Log Touch" so it opens the same Log touch sheet (for that thread) instead of immediately creating a touchpoint. User can set date/time and optional note; save creates the touchpoint. Quick touch from Shelf (if present) remains one-tap; if there is only "Log Touch", it opens the sheet.
  - Reuse the same sheet component as Thread Detail; pass thread id and default timestamp (now).
- Acceptance criteria:
  - Tapping "Log Touch" on a Shelf card opens the Log touch sheet. Saving creates a touchpoint for that thread with chosen date/time and note. Behavior matches Thread Detail Log flow. PRODUCT_STATE.md updated for Shelf interaction.

---

**Phase 21 – Execution order**

- P21-T01 then P21-T02. No API or contract changes required; POST /touchpoints already accepts timestamp.

## Phase 22 - Week/Month in Review (Review Tab)

**Scope:** Add a third tab "Review" that answers "What did I do this week/month?" with a day-by-day timeline of touchpoints. Range selector (week / month), reverse-chrono days, optional expand for notes, optional objectives-completed block. Calm, look-back only; no metrics or guilt.

**Reference:** PRD addendum "Week/Month in Review (Review Tab)" in prd.md.

### P22-T01 - Review tab, route, range selector, empty state

- Status: `done`
- Tags: `apps/mobile`, `ui`, `navigation`
- Depends on: none
- Deliverables:
  - Add a third tab **Review** to the tab bar (e.g. icon: calendar or clock/history; label "Review" or "Look back"). New route/screen for the Review tab content.
  - **Range selector:** Segmented control or dropdown for "This week" (last 7 days) and "This month" (last 30 days). Range is always up to today ("so far"). Persist selection in session or local state (implementer choice).
  - **Empty state:** When there are no touchpoints in the selected range, show calm copy: e.g. "Nothing this week yet" or "A quiet week. That's okay too." (and equivalent for month). No guilt language.
  - Screen title/header consistent with app (e.g. "Tend" in header if other tabs use it). No FAB on Review tab unless product specifies one.
- Acceptance criteria:
  - Tab bar has three tabs: Overview, Shelf, Review. Tapping Review shows the new screen.
  - Range selector switches between week and month; selected range is used for data (see P22-T02). Empty state shows when no touchpoints in range. PRODUCT_STATE.md updated with Review tab and screen description.

### P22-T02 - Day-by-day timeline (touchpoints by day, tap to thread, optional expand for notes)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `touchpoints`
- Depends on: P22-T01
- Deliverables:
  - **Data:** Fetch touchpoints for the selected range via GET /touchpoints with `since` set to start of week or month (no `threadId`). Use sufficient `limit` (e.g. 500) to cover the period. Group results by calendar day (user local time or UTC; document choice).
  - **Timeline UI:** Reverse-chronological list of days that have at least one touch. Each day shows: date (e.g. "Today", "Yesterday", "Sunday, Mar 1") and the list of threads touched that day (thread name + life area). Omit days with no touches.
  - **Tap thread:** Tapping a thread row navigates to thread detail (`/thread/[id]`).
  - **Expand for notes (optional):** Per day, allow expand/collapse to show touchpoint notes for that day. If a touch has a note, show it in context (e.g. under the thread line or in a small note block). No "No notes" placeholder.
  - **Loading and error:** Loading state while fetching; error state with retry or calm message if the request fails.
- Acceptance criteria:
  - Review screen shows days with touches in reverse order; each day lists threads touched; tap opens thread detail. If expand-for-notes is implemented, expanding a day shows notes where present. Empty state from P22-T01 still shows when no data in range. No new API endpoint required (use existing GET /touchpoints?since=&limit=).

### P22-T03 - Objectives completed this period (optional block)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `objectives`
- Depends on: P22-T02
- Deliverables:
  - **Data:** For the selected range (week or month), determine objectives completed in that period. If GET /objectives supports filtering by `completedAt` in range, use it; otherwise fetch objectives (e.g. by thread or all) and filter client-side by `completedAt` within the range.
  - **UI:** A compact section on the Review screen (e.g. below the timeline or at top, product choice), e.g. "Objectives completed this week" / "Objectives completed this month". List each with thread name + objective label. No big completion count as headline.
  - **Empty:** If no objectives completed in the period, omit the section or show a single calm line (e.g. "No objectives completed this week"); avoid making it feel like a goal.
- Acceptance criteria:
  - When there are objectives completed in the selected range, they appear in the objectives block with thread name and label. Tapping can optionally open the thread (recommended). When none, section is omitted or shows calm empty copy. Calm language throughout.

---

**Phase 22 – Execution order**

- P22-T01 (tab, route, range, empty) → P22-T02 (timeline, data, tap, notes) → P22-T03 (objectives block). T01 and T02 deliver the core "what did I do" experience; T03 is optional enhancement.

## Phase 23 - First-Run Onboarding Wizard

**Scope:** Guided setup wizard shown on first launch (zero threads). Welcome screen sets philosophy tone; life-area + thread selection wizard lets users populate the app with suggestions in one flow. Mobile-only, no API/contract/DB changes.

### P23-T01 - Onboarding wizard: welcome, life areas, threads

- Status: `done`
- Tags: `apps/mobile`, `onboarding`, `ui`
- Depends on: none
- Deliverables:
  - **Trigger:** Overview screen redirects to `/onboarding` when `allThreads.length === 0` after data loads (zero-threads check, no AsyncStorage flag needed). Existing users with threads are unaffected.
  - **Welcome step:** Full-screen. App name ("Tend"), philosophy tagline ("No streaks. No guilt. Just pick up where you left off."), "Get started" button, "Skip setup" link.
  - **Life areas step:** Multi-select chips for 9 curated suggestions (Work/ocean, Health/sage, Hobbies/amber, Learning/lavender, Creative/rose, Home/terra, Social/teal, Finance/forest, Self Care/plum); custom area text input; "Next" button; "Skip setup" link.
  - **Threads step:** For each selected area, suggestion chips + custom thread input per area. "Start tending" creates all life areas + threads sequentially via `mutateAsync()`, then navigates to tabs. "Skip setup" link.
  - **Route:** `app/onboarding.tsx` registered in `_layout.tsx` Stack with `headerShown: false`.
  - **.expo/types/router.d.ts** updated to include `/onboarding` route (auto-generated file; updated manually so typecheck passes before next dev-server start).
- Acceptance criteria:
  - Zero-thread user: Overview redirects to `/onboarding`; wizard completes and creates selected content; landing on Overview shows populated data.
  - Existing user with threads: no redirect; Overview loads normally.
  - "Skip setup" on any step (2 or 3) navigates directly to tabs with nothing created.
  - `pnpm --filter @tldr/mobile typecheck` and `pnpm --filter @tldr/mobile test` pass.

## Phase 24 - First-Run Tour (See Your Space + One Touch)

**Scope:** Optional post-onboarding flow: one-time nudge on Overview ("tap a thread to add your first touch") and one-time hint on Thread Detail (Quick touch vs Log). Both skippable; no mandatory steps. Mobile-only; reuse existing onboarding/first-run storage pattern.

### P24-T01 - First-run Overview nudge (one-time, skippable)

- Status: `done`
- Tags: `apps/mobile`, `onboarding`, `ui`
- Depends on: P23-T01
- Deliverables:
  - After wizard completion (or "Skip setup"), user lands on Overview. If "first-run tour" not yet completed/dismissed, show a compact card or banner above or below "Your Continuity" with copy such as: "Your threads are here. Tap one to add your first touch — that's how you pick up where you left off." Include a dismiss control ("I'll explore" or X); one tap dismisses and never shows again.
  - Persist "first-run tour dismissed" (or equivalent) in the same storage layer as onboarding (e.g. `onboarding-storage` or a dedicated first-run key). Nudge must not show again after dismiss.
  - No forced navigation; tapping a thread is the user's choice (e.g. they tap a What's Next chip or See All Threads and then a thread). Nudge is informational + invitation only.
- Acceptance criteria:
  - First time on Overview after onboarding, the nudge is visible. After dismiss, it never reappears. User can still use Overview normally (tap threads, FAB, etc.).
  - Storage key is persisted and read on Overview mount; nudge visibility depends on it. Reset-for-onboarding (or equivalent) may clear this flag so testers see the nudge again (optional; document in handoff if implemented).

### P24-T02 - First-run Thread Detail hint (Quick touch / Log, one-time)

- Status: `done`
- Tags: `apps/mobile`, `onboarding`, `ui`
- Depends on: P24-T01
- Deliverables:
  - When user opens Thread Detail, if they have not yet dismissed the hint and have not yet added any touch (anywhere), show a short one-time hint near the Quick touch / Log controls: e.g. "Quick touch = right now. Log = add a note. Either one counts." Dismissible (X or "Got it"); once dismissed or once the user adds any touch (any thread), never show again.
  - Reuse or extend first-run storage: e.g. "firstRunThreadHintDismissed" and/or "firstTouchRecorded" so the hint shows only once per user/device.
- Acceptance criteria:
  - First time on Thread Detail (and no touch recorded yet), hint is visible. After user adds a touch anywhere, or dismisses the hint, it never reappears on any Thread Detail.
  - Copy is calm and minimal; no progress or "step 2 of 2" language. `pnpm --filter @tldr/mobile typecheck` passes.

**Phase 24 – Execution order**

- P24-T01 (Overview nudge + storage) then P24-T02 (Thread Detail hint + storage). T01 delivers the "see your space" moment; T02 delivers the "one touch" explanation in context.

## Phase 25 - Active-Thread Filtering (Overview Viz + Objectives)

**Scope:** Two targeted filtering fixes: (1) Overview activity circle viz excludes life areas with no active threads; (2) Objectives screen excludes objectives from non-active threads. Reduces visual noise after life area consolidation. Likely mobile-only; may touch API if thread state is not already included in the objectives response.

### P25-T01 - Overview viz: exclude life areas with no active threads

- Status: `done`
- Tags: `apps/mobile`, `overview`, `life-areas`
- Depends on: none
- Deliverables:
  - In Overview screen, filter the life areas passed to the activity circle viz to include only life areas that have at least one thread with state `active`. Life areas where all threads are non-active (idea, shelved, archived, completed) are excluded.
  - "Active" = thread state `active` exactly — the same value used by the All Threads "Active" filter chip.
- Acceptance criteria:
  - Activity circle viz on Overview renders no bubble/section for a life area whose threads are all non-active.
  - Life areas with at least one active thread display as before.
  - Typecheck and relevant tests pass.

### P25-T02 - Objectives screen: exclude objectives from non-active threads

- Status: `done`
- Tags: `apps/mobile`, `objectives` (possibly `apps/api`, `packages/contracts`)
- Depends on: none
- Deliverables:
  - Inspect the objectives payload returned by GET /objectives?status=open: confirm whether thread state is included per objective.
  - If thread state is present in the response: filter client-side in the hook or screen to exclude objectives where `thread.state !== 'active'`.
  - If thread state is not present: add optional `threadStatus` query param to GET /objectives (contract + API), pass `threadStatus=active` from the hook. Update OpenAPI, API handler, and integration test.
  - Document which approach was taken in the handoff.
- Acceptance criteria:
  - Objectives screen shows only objectives whose parent thread is active. Objectives belonging to idea, shelved, archived, or completed threads do not appear.
  - If API changed: `pnpm --filter @tldr/contracts validate` passes and API integration test covers the new filter.
  - Typecheck and tests pass.

---

**Phase 25 – Execution order**

- P25-T01 and P25-T02 are independent; either order or parallel. Both are small and scoped to display filtering.

## Phase 26 - Thread Merge

**Scope:** Allow the user to merge one or more threads into a target thread. All touchpoints and objectives from the source threads move to the target thread; source threads are archived. Touches contracts, domain, API, and mobile.

### P26-T01 - Contract + domain: merge endpoint spec and validation

- Status: `done`
- Tags: `packages/contracts`, `packages/domain`
- Depends on: none
- Deliverables:
  - **Contract:** Add `POST /threads/{threadId}/merge` with request body `{ sourceThreadIds: string[] }` and response returning the updated target thread (ThreadResponse). Document behavior: all touchpoints and objectives from source threads are moved to the target; source threads are archived after merge.
  - **Domain:** Add `validateThreadMerge(targetId, sourceIds)`: validates `sourceIds` is non-empty, contains no duplicates, and no entry equals `targetId`. Export from domain package.
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes.
  - Domain typecheck and tests pass. Validation rejects: empty sourceIds, duplicate ids, sourceId === targetId.

### P26-T02 - API: implement POST /threads/:id/merge

- Status: `done`
- Tags: `apps/api`
- Depends on: P26-T01
- Deliverables:
  - Handler: verify all `sourceThreadIds` belong to the authenticated user; move all touchpoints (`UPDATE SET thread_id = targetId WHERE thread_id IN sourceIds`); move all objectives (same pattern); archive each source thread (`UPDATE state = 'archived'`); return updated target thread.
  - Use `validateThreadMerge` from domain before executing DB operations.
  - If any DB step fails, return a clear error (no partial-merge silent success).
- Acceptance criteria:
  - `POST /threads/:id/merge` moves all touchpoints and objectives from sources to target; source threads are archived; updated target thread is returned.
  - Integration test: merge two threads; assert touchpoints and objectives moved; assert source threads have state `archived`; assert target thread returned.
  - `pnpm --filter @tldr/api typecheck` and `pnpm --filter @tldr/api test` pass.

### P26-T03 - Mobile: thread merge UI

- Status: `done`
- Tags: `apps/mobile`, `ui`, `threads`
- Depends on: P26-T02
- Deliverables:
  - **Entry point:** In EditThreadSheet, add a "Merge threads into this one" action (e.g. below the delete action).
  - **Merge flow:** Opens a selection sheet listing all non-archived, non-current threads (name + life area for disambiguation). User selects one or more threads. Confirm button shows a clear warning: "Touchpoints and objectives from selected threads will be moved here. Those threads will be archived."
  - **On confirm:** Call `POST /threads/:id/merge`; on success invalidate thread list and detail caches; close the sheet and remain on the target thread detail. On error: show error message, allow retry or cancel.
  - **API client:** `mergeThreads(targetId, sourceThreadIds)` function and `useMergeThreads` hook.
- Acceptance criteria:
  - User can merge one or more threads into the current thread from EditThreadSheet. Warning is shown before executing. After merge, source threads are archived and their touchpoints and objectives appear in the target thread. Typecheck and tests pass.

---

**Phase 26 – Execution order**

- P26-T01 (contract + domain) → P26-T02 (API) → P26-T03 (mobile). T01 and domain have no dependency so can start immediately.

## Phase 27 - Soft Reset (Activity Baseline)

**Scope:** Let the user set a reset date that acts as a floor for all "time since last touch" calculations. Threads not touched after the reset date are treated as if they haven't been touched at all — they surface in What's Next immediately. The reset date affects Overview viz, What's Next, reconnect rhythm, and thread last-touched displays. The Review tab is explicitly unaffected (shows full history). Mobile-only; no API/DB changes.

### P27-T01 - Reset date storage and Settings UI

- Status: `done`
- Tags: `apps/mobile`, `settings`, `storage`
- Depends on: none
- Deliverables:
  - **Storage:** Add `resetDate` (ISO date string or null) to AsyncStorage with `getResetDate()`, `setResetDate(date)`, and `clearResetDate()` in a new or existing storage module (e.g. `lib/reset-storage.ts`).
  - **Settings screen:** Add a section (e.g. "Activity Baseline") with the current reset date displayed (or "Not set") and a "Set reset date" action. Tapping it opens a date picker defaulting to today; on confirm, saves the date. Show a "Clear reset" option when a date is set.
  - **Explanation copy:** Brief, calm description of what the reset date does, e.g. "Threads not touched since this date will appear as needing attention, as if starting fresh. Your history is preserved."
- Acceptance criteria:
  - User can set and clear a reset date from Settings. Date persists across app restarts. Settings displays the current reset date when set. Typecheck passes.

### P27-T02 - Apply reset date to Overview viz, What's Next, and thread displays

- Status: `done`
- Tags: `apps/mobile`, `overview`, `threads`
- Depends on: P27-T01
- Deliverables:
  - **Hook:** `useResetDate()` that reads the stored reset date and returns it (or null). Reactive to storage changes if possible (or reads on mount).
  - **Effective last touched:** wherever `lastTouchedAt` is used for reconnect rhythm or overdue calculations, compute `effectiveLastTouched = resetDate && lastTouchedAt < resetDate ? null : lastTouchedAt`. A null effective last touched means the thread has not been touched in the current baseline — treat it identically to a thread that has never been touched (surfaces immediately in What's Next; rhythm timer starts from reset date).
  - **Overview activity circle viz:** weight/size bubbles using only touches after the reset date (if set).
  - **Thread card last-touched display** (All Threads, Shelf): show last touch after the reset date; if no touch since reset date, show the same display as a never-touched thread.
  - **Review tab:** no change — shows full history regardless of reset date.
- Acceptance criteria:
  - With a reset date set: a thread last touched before the reset appears as not-yet-touched in What's Next and on thread cards; activity viz reflects only post-reset touches; Review tab still shows full history.
  - With no reset date: all behavior identical to current.
  - Typecheck and tests pass.

---

**Phase 27 – Execution order**

- P27-T01 (storage + Settings) → P27-T02 (apply to viz/calculations). T01 must complete first so reset date is readable.

## Workflow Rules for Agents

- Start only one ticket at a time in sequential mode.
- Update ticket status as soon as work starts/pauses/completes.
- If blocked, set status to `blocked` and write the blocker clearly.
- **Human-manual tickets**: Agents should skip these. They are tracked here for sequencing visibility but are executed by the human developer.
- At completion, attach:
  - files changed
  - tests run
  - known follow-ups (if any)

