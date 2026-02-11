# MVP Task Board (Agent-Ready)

This board is phase-first for clarity, with package ownership tags to keep future parallelization safe.

## Status Legend

- `todo`: not started
- `in_progress`: currently being worked
- `blocked`: waiting on dependency/decision
- `done`: complete and verified

## Phase 1 - Data Model + Backend/API Foundation

### P1-T01 - Initialize monorepo workspace skeleton

- Status: `done`
- Tags: `packages/domain`, `packages/contracts`, `apps/api`, `apps/mobile`, `setup`
- Depends on: none
- Deliverables:
  - Monorepo directories created per architecture.
  - Root scripts for lint/test/typecheck/dev.
- Acceptance criteria:
  - Workspace installs with `pnpm install`.
  - Each package/app is discoverable by workspace tooling.

### P1-T02 - Define core domain models and invariants

- Status: `done`
- Tags: `packages/domain`, `domain`
- Depends on: P1-T01
- Deliverables:
  - Activity/Objective/Touchpoint types and transition rules.
  - Validation utilities for state transitions.
- Acceptance criteria:
  - Invalid lifecycle transitions are rejected by domain rules.
  - Domain tests cover happy-path and invalid transitions.

### P1-T03 - Author OpenAPI v1 scaffold + core resources

- Status: `done`
- Tags: `packages/contracts`, `openapi`, `api`
- Depends on: P1-T02
- Deliverables:
  - OpenAPI spec for `/activities`, `/objectives`, `/touchpoints`, `/activities/{id}/transitions`.
  - Error envelope and pagination conventions (if used in MVP).
- Acceptance criteria:
  - Spec validates successfully.
  - Contract examples cover at least one success + one error case per resource.

### P1-T04 - Provision Supabase project and initial schema migrations

- Status: `done`
- Tags: `apps/api`, `database`, `supabase`
- Depends on: P1-T02
- Deliverables:
  - SQL migrations for core tables and indexes.
  - User-scoped ownership fields and timestamps.
- Acceptance criteria:
  - Migrations apply cleanly on fresh database.
  - Schema supports append-only touchpoint history.

### P1-T05 - Implement API skeleton with auth middleware

- Status: `done`
- Tags: `apps/api`, `auth`, `api`
- Depends on: P1-T03, P1-T04
- Deliverables:
  - Node API app skeleton with health endpoint.
  - Auth middleware enforcing user-scoped access.
- Acceptance criteria:
  - Unauthenticated requests to protected endpoints are rejected.
  - Authenticated request context includes stable user identity.

### P1-T06 - Implement activities/objectives/touchpoints endpoints

- Status: `done`
- Tags: `apps/api`, `api`, `supabase`
- Depends on: P1-T05
- Deliverables:
  - CRUD endpoints aligned to OpenAPI spec.
  - Transition endpoint with domain rule enforcement.
- Acceptance criteria:
  - Implemented responses match contract schemas.
  - Integration tests cover core CRUD + transition flows.

### P1-T07 - Add contracts-to-implementation drift checks

- Status: `done`
- Tags: `packages/contracts`, `apps/api`, `quality`
- Depends on: P1-T03, P1-T06
- Deliverables:
  - CI/local check ensuring contract and implementation stay aligned.
- Acceptance criteria:
  - Contract change without implementation update fails check (or vice versa, per chosen tooling).

## Phase 2 - Continuity Overview + Shelf Navigation

### P2-T01 - Build mobile app shell and navigation

- Status: `done`
- Tags: `apps/mobile`, `navigation`, `ui`
- Depends on: P1-T01
- Deliverables:
  - Screen shell for Overview, Shelf/Ideas, Activity Detail.
- Acceptance criteria:
  - Navigation works across target routes on Android/Web.

### P2-T02 - Implement data hooks for active/shelf activity queries

- Status: `done`
- Tags: `apps/mobile`, `data`, `hooks`
- Depends on: P1-T06, P2-T01
- Deliverables:
  - Typed query/mutation hooks for activity lists and updates.
- Acceptance criteria:
  - Active and shelf filters derive from canonical server state.

### P2-T03 - Implement Overview screen (active-only focus)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `overview`
- Depends on: P2-T02
- Deliverables:
  - Recently active and gently inactive sections.
  - Calm optional action affordances (no forced flows).
- Acceptance criteria:
  - Only active activities appear in overview sections.
  - UI states include loading, empty, and error handling.

### P2-T04 - Implement Shelf/Ideas screen

- Status: `done`
- Tags: `apps/mobile`, `ui`, `shelf`
- Depends on: P2-T02
- Deliverables:
  - List/create/edit shelf activities.
  - Promote shelf item to active.
- Acceptance criteria:
  - Shelf items can log notes/touchpoints without activation.

## Phase 3 - Activity Detail + Objective Management

### P3-T01 - Build Activity Detail data composition hook

- Status: `done`
- Tags: `apps/mobile`, `hooks`, `activity-detail`
- Depends on: P2-T02
- Deliverables:
  - Single typed view-model hook for detail screen sections.
- Acceptance criteria:
  - Derived values are computed from canonical data; no duplicated state mirrors.

### P3-T02 - Implement objective list and completion/archive interactions

- Status: `done`
- Tags: `apps/mobile`, `ui`, `objectives`
- Depends on: P3-T01
- Deliverables:
  - Objective rendering and status transitions.
- Acceptance criteria:
  - Objective actions persist and reload correctly after refresh.

### P3-T03 - Implement touchpoint timeline + quick add with note

- Status: `done`
- Tags: `apps/mobile`, `ui`, `touchpoints`
- Depends on: P3-T01
- Deliverables:
  - Ordered timeline and quick-touchpoint form.
- Acceptance criteria:
  - New touchpoints append and display in correct order.

## Phase 4 - MVA Interaction Improvements

### P4-T01 - Add optional MVA prompts for gently inactive activities

- Status: `done`
- Tags: `apps/mobile`, `ui`, `mva`
- Depends on: P2-T03
- Deliverables:
  - Dismissable MVA suggestions and completion action.
- Acceptance criteria:
  - Dismissed prompts do not force action and preserve calm UX.

### P4-T02 - Add mutation resilience (optimistic + rollback feedback)

- Status: `done`
- Tags: `apps/mobile`, `data`, `offline`
- Depends on: P4-T01
- Deliverables:
  - Optimistic updates with clear failure/retry handling.
- Acceptance criteria:
  - Failed writes surface clear state and allow retry without data corruption.

## Phase 5 - Google Calendar Integration

### P5-T01 - Implement Google auth scopes and token handling path

- Status: `done`
- Tags: `apps/api`, `auth`, `google-calendar`
- Depends on: P1-T05
- Deliverables:
  - Consent and secure token handling for calendar read access.
- Acceptance criteria:
  - Calendar access is user-scoped and safely denied on missing consent.

### P5-T02 - Build calendar events endpoint + overview integration

- Status: `done`
- Tags: `apps/api`, `apps/mobile`, `google-calendar`, `overview`
- Depends on: P5-T01, P2-T03
- Deliverables:
  - Upcoming-week events endpoint and UI presentation in overview.
- Acceptance criteria:
  - Event fetch failures degrade gracefully without breaking overview rendering.

## Phase 6 - Calm UX + Language Polish

### P6-T01 - Copy and tone audit across key flows

- Status: `done`
- Tags: `apps/mobile`, `ux-copy`
- Depends on: P3-T03, P4-T02, P5-T02
- Deliverables:
  - Updated strings for neutral, non-punitive language.
- Acceptance criteria:
  - No punitive or guilt-inducing wording in primary screens and errors.

### P6-T02 - Resilience/empty/error state polish pass

- Status: `done`
- Tags: `apps/mobile`, `ux`, `quality`
- Depends on: P6-T01
- Deliverables:
  - Consistent loading/empty/error treatment across MVP flows.
- Acceptance criteria:
  - All primary screens render meaningful fallback states.

## Phase 7 - Make It Real (Self-Sufficient App)

### P7-T01 - Create Activity UI (FAB + creation sheet)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`
- Depends on: P2-T03, P2-T04
- Deliverables:
  - Floating action button component visible on Overview and Shelf tabs
  - Bottom sheet with two-choice fork: "Something I'm doing" (active) / "An idea for later" (idea)
  - Name-only text input with single confirm button
  - `useCreateActivity` mutation with optimistic insert
  - Navigation to new activity's detail screen after creation
- Acceptance criteria:
  - User can create an active activity from the Overview tab
  - User can create an idea activity from the Shelf tab
  - FAB is consistently visible on both tab screens
  - Creation requires only a name; no other fields are mandatory
  - New activity appears immediately on the relevant tab (optimistic)
  - Creation failure shows inline error with retry option

### P7-T02 - Edit Activity UI (detail screen)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`
- Depends on: P3-T01
- Deliverables:
  - Edit surface on Activity Detail (header menu or edit section)
  - Editable fields: name, category, gentle interval
  - Gentle interval displayed as human-readable presets ("Every few days" / "Weekly" / "Twice a month" / "Monthly" / "No nudges")
  - Interval presets map to day values: 3 / 7 / 14 / 30 / null
  - PATCH mutation with optimistic update and rollback
- Acceptance criteria:
  - User can edit name, category, and gentle interval from the detail screen
  - Gentle interval is shown in human-readable language, never raw day counts
  - Changes persist after navigating away and returning
  - Edit UI is accessible but not the primary focus of the detail screen

### P7-T03 - Activity state transitions from Detail screen

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-lifecycle`
- Depends on: P3-T01
- Deliverables:
  - Contextual actions section on Detail screen showing valid transitions for current state
  - Calm, philosophy-aligned transition copy (see PRD addendum for full copy table)
  - Optimistic state transition with rollback on failure
  - UI updates to reflect new state immediately (badge, available actions)
- Acceptance criteria:
  - All valid state transitions per the domain state machine are available from detail
  - Only valid transitions for the current state are displayed
  - Transition copy uses calm, non-punitive language
  - After transition, detail screen reflects new state without requiring refresh
  - Invalid transitions are never shown

### P7-T04 - Delete Activity UI (with confirmation)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`
- Depends on: P7-T02
- Deliverables:
  - Delete option in the edit/settings area of Activity Detail (not alongside state transitions)
  - Confirmation dialog with honest language about data loss
  - DELETE mutation with navigation back to relevant tab on success
- Acceptance criteria:
  - Delete requires explicit confirmation before executing
  - Delete is not easily accidentally triggered (buried in edit area)
  - After deletion, user is navigated back to the Overview or Shelf tab
  - Deleted activity no longer appears in any list
  - Confirmation copy is honest but not scary

### P7-T05 - "This Week" reflection card on Overview

- Status: `done`
- Tags: `apps/mobile`, `ui`, `reflection`
- Depends on: P2-T03
- Deliverables:
  - "This Week" card component at top of Overview screen
  - Derives touched activities from existing touchpoint data (client-side, last 7 days)
  - Active week: lists activity names reconnected with
  - Quiet week: warm, non-judgmental message ("A quiet week. That's okay too.")
- Acceptance criteria:
  - Card shows only activities with touchpoints created in the last 7 days
  - Card shows activity names only — no counts, metrics, or comparisons
  - Quiet week message passes the calm test (no guilt, no pressure)
  - Card is always visible at top of Overview (contextual, not dismissable)

### P7-T06 - "What's Next?" gentle intentions section

- Status: `done`
- Tags: `apps/mobile`, `ui`, `reflection`
- Depends on: P7-T05
- Deliverables:
  - Section below "This Week" card showing untouched active activities as suggestions
  - Invitational framing: "Anything you'd like to reconnect with?"
  - Tappable activity chips/cards that navigate to detail
  - Section hidden when all active activities were touched this week
- Acceptance criteria:
  - Shows only active activities NOT touched in the last 7 days
  - Tapping a suggestion navigates to activity detail screen
  - Section is completely hidden when all active activities have recent touchpoints
  - Language is invitational, not prescriptive (no "you haven't done" phrasing)

### P7-T07 - Empty state refresh (post-Create)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `ux-copy`
- Depends on: P7-T01
- Deliverables:
  - Updated empty states on Overview and Shelf referencing the FAB
  - Consistent language with calm philosophy and new creation flow
- Acceptance criteria:
  - Overview empty state guides user toward "+" button
  - Shelf empty state guides user toward "+" button
  - No references to old or nonexistent navigation flows
  - Language is welcoming and pressure-free

## Workflow Rules for Agents

- Start only one ticket at a time in sequential mode.
- Update ticket status as soon as work starts/pauses/completes.
- If blocked, set status to `blocked` and write the blocker clearly.
- At completion, attach:
  - files changed
  - tests run
  - known follow-ups (if any)

