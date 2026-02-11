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

## Workflow Rules for Agents

- Start only one ticket at a time in sequential mode.
- Update ticket status as soon as work starts/pauses/completes.
- If blocked, set status to `blocked` and write the blocker clearly.
- At completion, attach:
  - files changed
  - tests run
  - known follow-ups (if any)

