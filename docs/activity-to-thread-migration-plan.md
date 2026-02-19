# Activity → Thread naming migration plan

Full migration from "Activity" to "Thread" across DB, API, code, and docs to avoid future confusion. User-facing copy and routes already use "Thread" (ADR-0017); this phase aligns internal naming.

## Scope clarification

**Only our internal entity is renamed.** "Activity" here means the internal entity we use in the product (the thing we've renamed to "Thread" for users). Change that everywhere in our DB, API, domain, and mobile code.

**Do not change external / third-party terminology.** Anything that is not our entity stays as-is. Examples:
- **Fitbit API:** Fitbit uses "activity" for workout types (run, bike, etc.) and in their API (e.g. `activities/list.json`, activity type IDs). We do not rename those — they refer to Fitbit's concept.
- **Our Fitbit config:** Our field that stores *which of our entities* is the Fitbit target (`target_activity_id` / `targetActivityId`) does refer to our entity, so it becomes `target_thread_id` / `targetThreadId`.
- **Domain:** A function like `getFitbitDisplayActivityName` works with Fitbit's workout name, not our entity — leave the name as-is (or optionally rename to `getFitbitDisplayWorkoutName` only for clarity in our codebase).

## Scope checklist (what you asked for + extras)

| Area | In your list | Details |
|------|--------------|---------|
| **DB tables/columns** | ✓ | Tables, enum, columns, indexes, triggers, RLS policies, trigger function bodies |
| **Code references** | ✓ | Variables, functions, types, filenames, comments, error/log strings |
| **API paths** | ✓ | Paths, query/body param names, response field names |
| **Documentation** | — | All docs (product, architecture, handoff, decisions, cursor rules, etc.) |
| **OpenAPI / contracts** | (part of API) | Paths, tags, schema names, parameter names, examples |
| **Test fixtures & seed data** | — | seed.sql, integration test payloads, OpenAPI examples (e.g. `act_123`) |
| **Fitbit integration** | — | `target_activity_id` / `targetActivityId` → `target_thread_id` / `targetThreadId` |
| **Scripts & deep links** | — | e.g. `scripts/capture-ux-screenshots.mjs` uses `/activity/...` → should use `/thread/...` |
| **Error messages** | (code) | DB trigger messages, API error strings (e.g. "activity % does not exist") |
| **Env vars / config** | — | None found; listed for completeness |

**Fitbit:** Our config field `target_activity_id` / `targetActivityId` points to our entity → rename to `target_thread_id` / `targetThreadId`. Fitbit's own API and response fields (workout "activity" type, etc.) are external — do not change.

---

## 1. Database

**Tables**
- `public.activities` → `public.threads`
- `public.activity_state_transitions` → `public.thread_state_transitions`

**Enum**
- `public.activity_state` → `public.thread_state` (values unchanged: idea, active, completed, archived)

**Columns**
- `objectives.activity_id` → `objectives.thread_id` (FK to `threads.id`)
- `touchpoints.activity_id` → `touchpoints.thread_id` (FK to `threads.id`)
- `thread_state_transitions.activity_id` → `thread_state_transitions.thread_id`
- `fitbit_integrations.target_activity_id` → `fitbit_integrations.target_thread_id` (FK to `threads.id`)

**Indexes** (rename for clarity; optional if we keep logical names)
- `idx_activities_*` → `idx_threads_*`
- `idx_objectives_activity` → `idx_objectives_thread`
- `idx_touchpoints_activity_timestamp` → `idx_touchpoints_thread_timestamp`
- `idx_activity_transitions_*` → `idx_thread_transitions_*`
- `idx_touchpoints_activity_external_id` → `idx_touchpoints_thread_external_id`

**Triggers**
- `trg_activities_set_updated_at` → `trg_threads_set_updated_at`
- `trg_activity_state_transitions_*` → `trg_thread_state_transitions_*`

**Functions**
- `enforce_child_user_match()`: references `public.activities`, `activity_id`; update to `public.threads`, `thread_id`. Error text: `'activity % does not exist'` → `'thread % does not exist'`.
- Touchpoint mutation trigger: exception text that mentions `activity_id` → `thread_id` (in `allow_touchpoint_edits` migration logic).

**RLS policies**
- `activities_user_isolation` → `threads_user_isolation`
- `activity_state_transitions_user_isolation` → `thread_state_transitions_user_isolation`

**Backwards compatibility:** None. Beta, single user — migration can be required. Do not support old API paths, old DB names, or old field names.

**Migration strategy:** One forward-only migration: rename enum (create new, backfill, drop old or use `ALTER TYPE ... RENAME` if available), rename table and columns, update all dependent objects.

---

## 2. API (OpenAPI + Fastify)

**Paths**
- `GET/POST /activities` → `GET/POST /threads`
- `GET/PATCH/DELETE /activities/{activityId}` → `GET/PATCH/DELETE /threads/{threadId}`
- `POST /activities/{activityId}/transitions` → `POST /threads/{threadId}/transitions`

**Query/body parameters**
- `activityId` (path/query) → `threadId`
- Touchpoints: filter `activityId` → `threadId`
- Objectives: request/response `activityId` → `threadId`
- Fitbit: `targetActivityId` → `targetThreadId`

**OpenAPI**
- Tag `Activities` → `Threads`
- Schemas: `Activity` → `Thread`, `ActivityState` → `ThreadState`, `ActivityResponse` → `ThreadResponse`, `ActivityListResponse` → `ThreadListResponse`, `CreateActivityRequest` → `CreateThreadRequest`, `UpdateActivityRequest` → `UpdateThreadRequest`, `TransitionActivityRequest` → `TransitionThreadRequest`
- Parameter `ActivityId` → `ThreadId`
- All property names `activityId` → `threadId` in schemas
- Example values: e.g. `act_123` can stay or become `thr_123` (optional)

**API app**
- `apps/api/src/routes/activities.ts` → `threads.ts`; register as `/threads`
- Handlers: all references to activity/activityId in params and body → thread/threadId
- `apps/api/src/lib/mappers.ts`: map DB rows (thread_id, etc.) to API shapes
- `apps/api/src/lib/recompute-last-touched.ts`: table/column names and any exported name (e.g. `recomputeActivityLastTouched` → `recomputeThreadLastTouched`)
- `apps/api/src/routes/fitbit.ts`: `target_activity_id` / `targetActivityId` → `target_thread_id` / `targetThreadId`
- `apps/api/src/lib/fitbit.ts`, `fitbit-sync.ts`: same
- `server.ts`: register `threadRoutes` instead of `activityRoutes`
- All integration tests: URLs, body fields, assertions
- Error and log messages: any API response or log that mentions the entity (e.g. "activity not found") → "thread"

---

## 3. Domain package

**Types** (`packages/domain/src/types.ts`)
- `ActivityState` → `ThreadState`
- `Activity` → `Thread`
- `Objective.activityId` → `Objective.threadId`
- `Touchpoint.activityId` → `Touchpoint.threadId`

**Validation** (`validation.ts`, `validation.test.ts`)
- `LIMITS.activityName` → `LIMITS.threadName`
- `validateActivityName` → `validateThreadName`

**Lifecycle** (`lifecycle.ts`, `lifecycle.test.ts`)
- `ACTIVITY_TRANSITIONS` → `THREAD_TRANSITIONS`
- `canTransitionActivityState` → `canTransitionThreadState`
- `assertValidActivityTransition` → `assertValidThreadTransition`
- Error message text: "Invalid activity transition" → "Invalid thread transition"

**Fitbit** (`fitbit.ts`, `fitbit.test.ts`)
- `getFitbitDisplayActivityName` → optional rename to `getFitbitDisplayWorkoutName` (Fitbit's "activity" = workout type; avoids confusion with our Thread entity)

---

## 4. Mobile app

**API client**
- `apps/mobile/lib/api/activities.ts` → `threads.ts`; all endpoints `/activities` → `/threads`, param names `activityId` → `threadId`
- `apps/mobile/lib/api/types.ts`: re-export `Thread`, `ThreadState` from domain; `ActivityListResponse` → `ThreadListResponse`, etc.; request types `CreateActivityRequest` → `CreateThreadRequest`, `UpdateActivityRequest` → `UpdateThreadRequest`; body/response fields `activityId` → `threadId`

**Hooks**
- `use-activities.ts` → `use-threads.ts`; return type and variable names
- `use-activity-detail.ts` → `use-thread-detail.ts`; `activityId` param → `threadId`, return `activity` → `thread` where appropriate

**Components** (rename files + internal references)
- `EditActivitySheet.tsx` → `EditThreadSheet.tsx`
- `CreateActivitySheet.tsx` → `CreateThreadSheet.tsx`
- `ActivityCard.tsx` → `ThreadCard.tsx`
- `ShelfActivityCard.tsx` → `ShelfThreadCard.tsx`
- `QuietActivityPromptCard.tsx` → `QuietThreadPromptCard.tsx`
- `CreateActivityFAB.tsx` → `CreateThreadFAB.tsx`
- `ActivityTransitions.tsx` → `ThreadTransitions.tsx`

**Helpers**
- `lib/activity-helpers.ts` → `thread-helpers.ts`; `activity-helpers.test.ts` → `thread-helpers.test.ts`
- Function names/comments that say "activity" in the sense of our entity → "thread"

**Screens**
- `app/thread/[id].tsx`: already route `/thread`; update imports and variable names (e.g. `activityId` → `threadId`, `activity` → `thread` from hook)
- `app/(tabs)/index.tsx`, `app/all-threads.tsx`, `app/life-area/[id].tsx`, `app/(tabs)/shelf.tsx`: use new hooks/components/helpers and `thread`/`threadId` naming
- No `app/activity/` route exists (already migrated to `/thread` in ADR-0017)

**Fitbit UI**
- `FitbitSettingsCard.tsx`, `use-fitbit.ts`, `use-fitbit-auto-sync.ts`, `lib/api/fitbit.ts`: `targetActivityId` → `targetThreadId`; "target activity" copy → "target thread" where user-facing

---

## 5. Documentation

- **DECISIONS.md**: Update ADR-0017 to state that internal naming is now Thread (API, DB, domain, code); remove "Internal naming unchanged".
- **PRODUCT_STATE.md**: Replace Activity with Thread in table and API path descriptions.
- **ARCHITECTURE.md**: `/activities` → `/threads` in API examples.
- **IMPLEMENTATION_PLAN.md**: Contract/API references from activities to threads.
- **AGENT_HANDOFF.md**: Any "activity" references that mean our entity → "thread"; file paths updated.
- **TASKS_ARCHIVE.md**: Optional pass to align terminology for future readers.
- **docs/** (e.g. SlideUpSheet-ideal-pattern, prompt-align-sheets, life-area-visualization, BottomSheet-component-plan, feedback-by-feature): Replace EditActivitySheet/CreateActivitySheet and "activity" (entity) with EditThreadSheet/CreateThreadSheet and "thread".
- **.cursor/rules/** (product-ux-agent, tech-lead-agent): Update example mentions of "Activity" entity to "Thread".

---

## 6. Scripts and external references

- **scripts/capture-ux-screenshots.mjs**: URL `/activity/20000000-...` → `/thread/20000000-...`
- Any other scripts or configs that reference `/activities` or `activityId` in URLs or payloads.

---

## 7. Execution order (contract-first, vertical slices)

1. **Contract** — OpenAPI: paths, tags, schemas, parameters, examples.
2. **Domain** — Types, validators, lifecycle (and optional Fitbit display name rename).
3. **DB migration** — Single migration: enum, tables, columns, triggers, RLS, functions.
4. **API** — Routes, mappers, fitbit, recompute, server registration, integration tests.
5. **Mobile** — API client + types, hooks, components (renames + content), screens, Fitbit UI.
6. **Docs** — DECISIONS, PRODUCT_STATE, ARCHITECTURE, IMPLEMENTATION_PLAN, AGENT_HANDOFF, docs/, cursor rules, scripts.

---

## What you might have missed (summary)

- **Documentation** beyond code comments: PRODUCT_STATE, ARCHITECTURE, IMPLEMENTATION_PLAN, DECISIONS, handoff, cursor rules, other docs.
- **OpenAPI schema/parameter names** (not just paths): e.g. `Activity`, `ActivityState`, `activityId`, `CreateActivityRequest`, `targetActivityId`.
- **Test and seed data**: seed.sql, integration test URLs/bodies, OpenAPI examples.
- **Fitbit**: `target_activity_id` / `targetActivityId` in DB and API; optional rename of `getFitbitDisplayActivityName` for clarity.
- **DB enum and transition table**: `activity_state`, `activity_state_transitions`, and all trigger/function/RLS names and error messages.
- **Scripts and deep links**: e.g. screenshot script using `/activity/...`.
- **Error and log messages** in DB and API that mention "activity".
