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

## Phase 14 - Settings + Fitbit Integration + In-App Feedback

Scope:
- Add the first Settings screen (gear icon from Overview header, stack screen with Integrations + Account sections).
- Implement Fitbit OAuth integration: connect account, store tokens, map to a target activity, auto-import workouts as touchpoints.
- Add in-app feedback button: draggable floating button on all screens, writes to a feedback DB table for AI summarization.

Outputs:
- Settings screen with Integrations section, Account section (sign out), and About section.
- Fitbit OAuth flow: connect, disconnect, token storage + refresh.
- Fitbit sync engine: poll recent workouts, deduplicate by external ID, create touchpoints with source "fitbit".
- Fitbit UI: settings card with activity picker, activity detail badge + sync button, auto-sync on app open.
- Feedback floating button: draggable, bottom sheet with text input, POST to feedback table.
- Feedback API: POST /feedback endpoint, DB table with screen context + metadata.

Acceptance criteria:
- Settings screen accessible from Overview header gear icon.
- Feedback button visible on all screens, submits successfully to DB.
- Fitbit OAuth flow completes end-to-end (connect, pick activity, see imported touchpoints).
- Fitbit workouts appear as touchpoints with "fitbit" source badge.
- Auto-sync fires silently on app open; manual sync available in settings and on activity detail.
- Disconnect Fitbit cleanly removes tokens; existing touchpoints preserved.
- All quality gates pass: typecheck + test across all touched packages.

Notes:
- P14-T05 is a human-manual task (Fitbit developer app registration). Agent tasks can stub env vars but need real credentials for E2E testing.
- Feedback ships first (P14-T02–T04) for immediate beta value while Fitbit integration is built.
- Fitbit multi-activity mapping (routing different workout types to different activities) is a research item for a future phase.
- Google Calendar connect UI is intentionally deferred from this phase to maintain focus.
- **Critical DB note**: The `touchpoint_source` Postgres enum must be extended with `ALTER TYPE touchpoint_source ADD VALUE 'fitbit'` in the P14-T06 migration. Without this, inserting Fitbit-sourced touchpoints will fail with a constraint violation. This is additive and forward-only (safe per ADR-0013).
- **Redirect URI pattern**: Fitbit OAuth uses the same redirect pattern as Google Calendar and Google Sign-In — the mobile deep link (`tend://fitbit-callback`) captures the redirect, and the mobile app sends the auth code to `POST /fitbit/callback`. The Fitbit dev console redirect URI must match the deep link, not the API host.
- **Architecture decision**: ADR-0016 documents the Fitbit integration strategy (OAuth, token storage, dedup, sync). Reference it for implementation details.
- **Parallel work opportunity**: P14-T01 (Settings), P14-T02 (Feedback DB), P14-T06 (Fitbit DB), and P14-T07 (Domain updates) have no dependencies on each other and can be worked in parallel if multiple agents are available.

## Parallelization Triggers (Later)

Parallel multi-agent mode is allowed after:

- contracts are stable for a phase slice, and
- package ownership is clear for each ticket, and
- test/lint gates are green in baseline.

When enabled, preferred split:

- Agent A: contracts + API
- Agent B: domain rules + tests
- Agent C: UI integration (after contracts are merged)

