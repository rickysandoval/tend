# Implementation Plan (MVP)

This plan translates `prd.md` and `ARCHITECTURE.md` into an execution model optimized for long-running agent work.

## Execution Mode

- Default mode: single-agent sequential execution.
- Parallelization policy:
  - Do not run parallel agents on the same file or package at the same time.
  - Parallel work is allowed only when task boundaries are package-separated or contract-complete.
- Completion policy:
  - Each task is done only when acceptance criteria and required tests pass.

## Delivery Gates

Every phase follows the same gate:

1. Contracts updated (if API/data shape changed).
2. Implementation complete in touched layers.
3. Tests added/updated in touched layers.
4. Lint/type checks clean for touched files.
5. Handoff note written with what changed and what is next.

## Phase Plan

## Phase 1 - Data Model + Backend/API Foundation

Scope:
- Define initial domain models for Activity, Objective, Touchpoint, and lifecycle transitions.
- Stand up Node API service skeleton with Supabase-backed persistence.
- Establish OpenAPI scaffold and initial endpoint set.

Outputs:
- Contract stubs for `/activities`, `/objectives`, `/touchpoints`, `/activities/{id}/transitions`.
- Initial migrations for core entities.
- Basic authenticated CRUD + transition endpoints.

Acceptance criteria:
- Core entities persisted and retrieved per authenticated user.
- State transitions are validated and auditable.
- OpenAPI spec matches implemented endpoints.

## Phase 2 - Continuity Overview + Shelf Navigation

Scope:
- Build primary overview screen for active activities.
- Build shelf/ideas screen with create/edit/touch support.

Outputs:
- Overview with recently active and gently inactive sections.
- Shelf/ideas flow with state promotion to active.

Acceptance criteria:
- Active-only filtering is correct and derived from canonical state.
- Shelf activities can be touched and edited without activation.
- Screen logic separated from presentational components.

## Phase 3 - Activity Detail + Objective Management

Scope:
- Activity detail view for history, objectives, and quick updates.

Outputs:
- Objective list with completion/archive handling.
- Touchpoint timeline with optional notes.

Acceptance criteria:
- Objective state changes are persisted and reflected in UI.
- Touchpoint history is append-only and correctly ordered.

## Phase 4 - MVA Interaction Improvements

Scope:
- Add dismissable MVA interactions for gently inactive activities.

Outputs:
- Optional MVA prompts with mark-as-touched behavior.
- Undo/failure handling for write actions.

Acceptance criteria:
- MVA interactions remain optional and non-punitive.
- Touchpoint entries created correctly from MVA actions.

## Phase 5 - Google Calendar Integration

Scope:
- Implement Google consent and upcoming-week event display.

Outputs:
- Auth alignment for calendar scopes.
- Event fetch and rendering in overview.

Acceptance criteria:
- Calendar data loads reliably and degrades gracefully on failure.
- No cross-user data leakage in token or event access.

## Phase 6 - Calm UX and Language Polish

Scope:
- Refine copy, empty states, and error states for calm tone.

Outputs:
- UX language pass and resilience pass across key flows.

Acceptance criteria:
- Core flows have clear, neutral feedback on success/failure.
- No punitive language or forced flows in primary interactions.

## Phase 13 - Go Live (Tend Android APK)

Scope:
- Add production authentication (Google Sign-In via Supabase Auth) to the mobile app.
- Configure Expo for production Android builds (EAS Build, APK sideloading).
- Set up production infrastructure (remote Supabase, Railway API hosting).
- Rename app to "Tend" across user-facing surfaces.

Outputs:
- Login screen with Google Sign-In, session persistence, logout.
- EAS build config producing installable Android APK.
- Production API deployed and accessible.
- Production Supabase with all migrations applied.

Acceptance criteria:
- APK installs on a real Android device.
- Google Sign-In flow completes end-to-end.
- User data persists across app restarts.
- API auth middleware works with production Supabase JWTs (zero API changes).
- Dev auth (`useDevAuth`) still works for local development.
- Security checklist in RUNBOOK.md §14 verified.

Notes:
- This phase includes human-manual infrastructure tasks (Supabase, Google Cloud Console, Railway) alongside agent code tasks.
- Agent tasks (P13-T04, P13-T05) use environment variables and can proceed without production credentials.
- Human tasks (P13-T01–T03, P13-T06) provide the actual production values and run the first build.
- Reference: `LAUNCH_PLAN.md` for full strategic context, `RUNBOOK.md` §11–14 for production ops.

## Parallelization Triggers (Later)

Parallel multi-agent mode is allowed after:

- contracts are stable for a phase slice, and
- package ownership is clear for each ticket, and
- test/lint gates are green in baseline.

When enabled, preferred split:

- Agent A: contracts + API
- Agent B: domain rules + tests
- Agent C: UI integration (after contracts are merged)

