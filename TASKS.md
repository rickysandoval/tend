# MVP Task Board (Agent-Ready)

This board is phase-first for clarity, with package ownership tags to keep future parallelization safe.

**Full workflow focused read:** Read Status legend; find the **current phase** (first phase with a `todo`) and read that phase in full; read next phase header + first 1–2 tickets. For done phases, read only phase header and ticket IDs—skip deliverables/acceptance criteria. See `AGENT_WORKFLOW_TIERS.md`.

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

## Phase 8 - Life Balance + Visual Identity

### P8-T01 - Design language refresh (typography, spacing, color tokens)

- Status: `done`
- Tags: `apps/mobile`, `design`, `foundation`
- Depends on: none
- Deliverables:
  - Extended typography scale: hero, section header, body, metadata sizes/weights
  - Life area color palette: 6-8 muted accent colors with accessible contrast ratios
  - Updated spacing constants: hero zone, content zone, admin zone distinctions
  - Design tokens documented in a shared constants file
- Acceptance criteria:
  - Typography scale has at least 4 distinct levels with visible difference
  - Color palette has 6-8 colors that are harmonious and meet accessibility contrast requirements
  - Spacing constants create visible breathing room between major sections
  - Tokens are importable from a single source across all mobile components

### P8-T02 - Life area color mapping and grouping logic

- Status: `done`
- Tags: `apps/mobile`, `data`, `life-areas`
- Depends on: P8-T01
- Deliverables:
  - Deterministic color mapping function: life area name → palette color (consistent across sessions)
  - `useActivitiesByLifeArea` hook: groups activities by category, provides area metadata (color, activity count, last touched)
  - "Other" / uncategorized grouping for activities without a category
  - Life area type definitions (client-side only, derived from existing category strings)
- Acceptance criteria:
  - Same life area name always maps to the same color
  - Activities without a category are grouped under "Other" (not hidden)
  - Hook returns grouped data ready for rendering (areas with their activities)
  - No backend changes — purely client-side derivation from existing `category` field

### P8-T03 - Activity Detail screen redesign (visual hierarchy)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-detail`, `design`
- Depends on: P8-T01
- Deliverables:
  - Hero zone: large activity name, life area color accent, state badge, last touched — generous spacing
  - Primary zone: Quick Touch + Note as the most prominent interactive element
  - Depth zone: Focuses and Touchpoint timeline as softer, explorable sections
  - Admin zone: Settings and state transitions behind "⋯" menu (not standalone section)
  - Life area color accent in hero zone (badge, subtle tint, or colored border)
- Acceptance criteria:
  - Four visual layers are clearly distinguishable (hero, primary, depth, admin)
  - Quick Touch is the most visually prominent interactive element on the screen
  - Screen has noticeably more whitespace and breathing room than current design
  - Life area color is visible in the hero zone
  - No content is removed — all current functionality is still accessible

### P8-T04 - Rename Objectives → Focuses + visual softening

- Status: `done`
- Tags: `apps/mobile`, `ui`, `ux-copy`, `activity-detail`
- Depends on: P8-T03
- Deliverables:
  - "Objectives" renamed to "Focuses" in all UI copy (section headers, empty states, add form)
  - Visual treatment changed from checkbox-list to softer cards/chips
  - Section header: "Current Focuses" (no count in header)
  - Empty state: "No focuses yet — add one when you have a direction in mind"
  - Completion interaction preserved but presented as acknowledgment, not task-checking
- Acceptance criteria:
  - No instance of the word "Objectives" in user-facing UI copy
  - Visual treatment is visibly different from a todo list (no checkboxes as primary visual)
  - Add, complete, and archive interactions still work correctly
  - Count is not displayed in the section header
  - Component file names updated to reflect "focuses" naming

### P8-T05 - Move lifecycle actions to "⋯" menu

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-detail`
- Depends on: P8-T03
- Deliverables:
  - Remove standalone "Actions" section from detail screen
  - State transitions moved into "⋯" menu alongside edit/settings options
  - Menu shows only valid transitions for current state
  - Same calm transition copy from Phase 7 preserved
- Acceptance criteria:
  - No "Actions" section visible on the detail screen surface
  - All state transitions accessible via "⋯" menu
  - Only valid transitions for current state are shown in menu
  - Calm transition copy (e.g., "Move to shelf — it'll be here when you're ready") preserved exactly
  - Settings (edit name, category, interval, delete) also accessible from same menu

### P8-T06 - Overview redesign: life-area-grouped layout

- Status: `done`
- Tags: `apps/mobile`, `ui`, `overview`, `life-areas`
- Depends on: P8-T01, P8-T02
- Deliverables:
  - Activities grouped under life area headers with colored accents
  - Area headers show life area name with accent color
  - Quiet areas have softer visual treatment than active ones
  - Collapse/expand per area (session-persisted)
  - "All Activities" link/button accessible from overview
- Acceptance criteria:
  - Activities are visually grouped by life area (category)
  - Each area header displays the area's assigned color
  - Uncategorized activities appear in "Other" section (not hidden)
  - Expand/collapse works per area and persists for the session
  - Overview is scannable with 10+ activities across multiple areas
  - "All Activities" navigation is clearly accessible

### P8-T07 - "This Week" + "What's Next?" life area evolution

- Status: `done`
- Tags: `apps/mobile`, `ui`, `reflection`, `life-areas`
- Depends on: P8-T02, P8-T06
- Deliverables:
  - "This Week" card speaks in life area terms: "This week you connected with Music and Projects"
  - Quiet areas mentioned gently: "Self Care has been quiet — ready when you are"
  - "What's Next?" groups suggestions by quiet life area: "Music has been quiet. Guitar? Singing?"
  - Single-activity areas use the activity name instead of area name
- Acceptance criteria:
  - "This Week" card names life areas, not individual activities (unless area has only one activity)
  - Quiet area messaging passes calm test (no guilt, no metrics)
  - "What's Next?" groups untouched activities by their life area
  - "What's Next?" hidden when all areas have been touched this week
  - Fallback to activity-level language when areas are unavailable (no categories assigned)

### P8-T08 - "All Activities" screen

- Status: `done`
- Tags: `apps/mobile`, `ui`, `navigation`, `life-areas`
- Depends on: P8-T02, P8-T06
- Deliverables:
  - New screen accessible via link/button from Overview (not a third tab)
  - All activities shown grouped by life area with colored headers
  - State filter chips: Active, Ideas, Completed, Archived, All
  - Each card shows: name, state badge, last touched, life area color accent
  - Tapping navigates to activity detail
- Acceptance criteria:
  - Screen shows activities across ALL states (including completed and archived)
  - Grouped by life area with consistent color treatment
  - State filter chips work correctly and can be combined
  - Completed and archived activities are visible here (not accessible elsewhere)
  - New file-based route created for the screen

### P8-T09 - Optional life area picker in Create flow

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`, `life-areas`
- Depends on: P8-T02
- Deliverables:
  - Life area selection step after name input in FAB creation sheet
  - Existing life areas shown as tappable colored chips
  - "+ New area" chip for free text entry
  - "Skip" option always available
  - Category set on creation if area selected
- Acceptance criteria:
  - Life area picker appears after name entry in create flow
  - Existing areas shown with their assigned colors
  - Creating without selecting an area still works (skippable)
  - New area creation via free text works inline
  - Does not add more than 1 second to creation flow for users who skip
  - New activity lands in correct life area group on overview

## Phase 9 - Polish & Fixes

### P9-T01 - Fix quiet activity logic (respect interval + creation date)

- Status: `done`
- Tags: `apps/mobile`, `bug`, `logic`
- Depends on: none
- Deliverables:
  - Update `isGentlyInactive` (or equivalent) to use `(lastTouchedAt ?? createdAt)` as baseline
  - Compare against `gentleIntervalDays` (default 7) to determine quiet status
  - Audit all consumers: activity-helpers, LifeAreaSection quiet counting, WhatsNextSection, ThisWeekCard, MvaPromptCard trigger logic
- Acceptance criteria:
  - A brand new activity with no touchpoints is NOT shown as quiet
  - An activity with `gentleIntervalDays: 7` is not quiet until 7 days after its last touch (or creation)
  - An activity with `gentleIntervalDays: 30` is not quiet until 30 days have passed
  - Activities with `gentleIntervalDays: null` ("No nudges") are never shown as quiet
  - Quiet count in collapsed life area headers reflects the corrected logic

### P9-T02 - Rename "Focuses" back to "Objectives" in UI copy

- Status: `done`
- Tags: `apps/mobile`, `ux-copy`
- Depends on: none
- Deliverables:
  - Replace all user-facing instances of "Focuses" / "focuses" with "Objectives" / "objectives" in UI copy
  - Update section headers, empty states, add form placeholder text
  - Keep the Phase 8 card-based visual treatment (no checkboxes)
  - Component filenames may optionally be updated (engineering discretion)
- Acceptance criteria:
  - No user-facing instance of "Focuses" or "focuses" remains in the app
  - Card-based visual treatment is unchanged
  - Add/complete/archive interactions still work correctly

### P9-T03 - Life area sections default collapsed + header layout enrichment

- Status: `done`
- Tags: `apps/mobile`, `ui`, `overview`
- Depends on: none
- Deliverables:
  - Change default expand/collapse state to collapsed for all life area sections
  - Update collapsed header to two-line layout:
    - Line 1: Area name + last touched recency (left), count + chevron (right)
    - Line 2: "N activities · M quiet" (only show quiet count when > 0)
  - Expand/collapse toggle still works, session-persisted
- Acceptance criteria:
  - All life area sections are collapsed on initial load
  - Collapsed header shows area name, recency, activity count, and quiet count
  - Quiet count hidden when 0 (shows just "3 activities")
  - 5+ collapsed sections are scannable without scrolling
  - Expanding a section still shows the full activity list
  - Expand/collapse state persists for the session

### P9-T04 - Move admin menu to header (bottom sheet)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-detail`
- Depends on: none
- Deliverables:
  - Add "⋯" button to Activity Detail screen header (top-right)
  - Tapping opens a bottom sheet with current admin content: settings (name, category, interval), state transitions, delete
  - Remove the inline admin section from the bottom of the detail screen
  - Bottom sheet uses same calm copy and transition logic from Phase 7/8
- Acceptance criteria:
  - "⋯" is visible in header without scrolling
  - All admin actions (edit name, edit category, edit interval, state transitions, delete) accessible from bottom sheet
  - Only valid transitions shown for current state
  - Delete confirmation dialog still works from within the sheet
  - No admin section visible at the bottom of the detail screen

### P9-T05 - Auto-continue on new life area in create flow

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`
- Depends on: none
- Deliverables:
  - When user submits a new life area name (keyboard return or confirm), auto-proceed to activity creation
  - No additional "Start tracking" tap required after entering a new area name
- Acceptance criteria:
  - Creating a new life area name and confirming auto-triggers activity creation
  - Selecting an existing life area chip still requires explicit "Start tracking" tap (existing behavior)
  - Skip still works as before
  - Activity is created with the new area name as category

### P9-T06 - Touchpoint editing (vertical slice: DB → API → contract → UI)

- Status: `done`
- Tags: `apps/api`, `apps/mobile`, `packages/contracts`, `vertical-slice`
- Depends on: P9-T01 (quiet logic must be correct before editing timestamps)
- Deliverables:
  - DB migration: allow updates to `note` and `timestamp` columns on touchpoints table (remove any update restriction triggers)
  - OpenAPI contract: add `PATCH /touchpoints/:id` with `{ timestamp?: string, note?: string }` body
  - API route: PATCH handler validating ownership, allowing only `note` and `timestamp` fields, rejecting changes to `source` or `activityId`
  - Domain documentation: `source` and `activityId` are immutable post-creation
  - Mobile: `useUpdateTouchpoint` mutation hook with optimistic update
  - Mobile: Long-press interaction on TouchpointTimeline items
  - Mobile: Edit sheet component with date/time picker + note text field
  - Update `lastTouchedAt` on activity if edited timestamp is newer than current value
- Acceptance criteria:
  - User can long-press a touchpoint to open an edit sheet
  - Timestamp can be changed via date/time picker
  - Note can be added, edited, or cleared
  - `source` field cannot be changed (not shown as editable)
  - Edited touchpoint appears correctly in timeline after save
  - No "(edited)" indicator shown — corrected version is the truth
  - API returns 400 if attempting to change `source` or `activityId`
  - Touchpoint DELETE still returns 400 (append-only for existence)
  - Drift check passes with new PATCH endpoint

## Phase 10 - Local Data Durability

### P10-T01 - Add forward-only local migration workflow

- Status: `done`
- Tags: `apps/api`, `workflow`, `database`
- Depends on: none
- Deliverables:
  - Add non-destructive migration command(s) for local development (for example, `db:migrate` -> `supabase migration up`)
  - Update API/local scripts so migration and reset workflows are distinct and explicit
  - Update `RUNBOOK.md` with a default migration path and a clear reset fallback path
- Acceptance criteria:
  - Pending migrations can be applied locally without wiping existing data
  - `db:reset` remains available and documented as a recovery path, not the default
  - Runbook guidance clearly differentiates routine migration vs destructive reset usage

### P10-T02 - Build rich temporal seed dataset for local UX evaluation

- Status: `done`
- Tags: `apps/api`, `supabase`, `seed-data`, `ux-validation`
- Depends on: P10-T01
- Deliverables:
  - Collaborate with the human developer to define a usage-fit seed profile before implementation:
    - target number of activities and life areas
    - typical activity/objective state distribution
    - realistic touch cadence and quiet windows based on actual usage
  - Expand `apps/api/supabase/seed.sql` (or equivalent seed path) with realistic per-user data:
    - multiple life areas/categories
    - activities across `idea`, `active`, `completed`, `archived`
    - objectives across `open`, `completed`, `archived`
    - touchpoints distributed across time windows (today, 2-3 days, 8-10 days, 30+ days)
  - Ensure seeded timestamps exercise quiet/nudge/reflection logic immediately after reset
  - Add concise comments documenting seed intent so future schema updates preserve scenario coverage
- Acceptance criteria:
  - Seed profile assumptions are reviewed with and approved by the human developer before finalizing seed data
  - After reset + seed, app surfaces meaningful non-empty states across Overview, Shelf, Detail, and All Activities
  - Temporal behavior (for example gently inactive and this-week logic) is testable without manual data entry
  - Seeded data feels representative of the human developer's real usage patterns during manual walkthrough
  - Seed executes cleanly on a fresh local database

### P10-T03 - Add migration safety guardrails to agent workflow docs

- Status: `done`
- Tags: `docs`, `agent-workflow`, `database`
- Depends on: P10-T01
- Deliverables:
  - Update agent workflow docs with migration authoring guidance:
    - prefer additive schema changes
    - backfill before adding hard constraints
    - avoid drop-and-recreate unless explicitly justified
  - Add a short local-data-preservation note to handoff expectations
- Acceptance criteria:
  - Workflow docs explicitly steer agents toward non-destructive migration paths
  - Future DB-related handoffs include migration strategy notes when relevant
  - Documentation clearly captures when destructive reset is appropriate

## Phase 11 - UX Fixes (Post Playtest)

### P11-T01 - Touchpoint edit UX fixes (web affordance + validation)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `touchpoints`, `web`
- Depends on: none
- Deliverables:
  - Web-only edit affordance for touchpoints (hover-revealed button) to open edit sheet
  - Validate date/time edits; prevent silent no-op when input is invalid
  - Improve web date/time input ergonomics (native date/time where feasible)
- Acceptance criteria:
  - On web, a user can edit a touchpoint without relying on long-press
  - Invalid date/time shows inline validation feedback and does not close the sheet
  - Valid date/time edits persist and reflect in timeline immediately (optimistic)

### P11-T02 - Create Activity Sheet: remove redundant secondary action on life area step

- Status: `done`
- Tags: `apps/mobile`, `ui`, `activity-crud`
- Depends on: none
- Deliverables:
  - Remove the life-area-step secondary "Skip/Back" button
  - Keep "Start tracking" creating activities with or without a life area selected
- Acceptance criteria:
  - Creating with no life area selected works via "Start tracking"/"Save idea"
  - Selecting a life area and creating still works
  - Users can unselect a life area by tapping the selected chip

### P11-T03 - Small UI polish (spacing + objective empty feedback + What's Next copy)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `ux-copy`, `polish`
- Depends on: none
- Deliverables:
  - Shelf padding uses shared spacing tokens for consistency
  - Objective add action provides clear feedback when input is empty
  - `WhatsNextSection` replaces "has been quiet" with neutral recency text (e.g. `Music · 2d ago`)
- Acceptance criteria:
  - Shelf and Overview padding feel consistent
  - Empty objective add is clearly blocked with visible feedback
  - What's Next shows recency without "quiet" phrasing

## Phase 12 - Life Areas as First-Class Entity

### P12-T01 - ADR: Life Areas table + activities FK + transition plan

- Status: `done`
- Tags: `docs`, `architecture`, `database`
- Depends on: none
- Deliverables:
  - ADR entry in `DECISIONS.md` documenting: `life_areas` table schema, `activities.life_area_id` FK, backfill strategy from `category`, deprecated `category` retention during transition
  - Clear statement of the additive migration approach and data preservation guarantees
- Acceptance criteria:
  - ADR covers table schema (`id`, `user_id`, `name`, `color`, `sort_order`, timestamps)
  - ADR covers `activities.life_area_id` FK with `on delete set null`
  - ADR covers unique constraint: `(user_id, lower(trim(name)))`
  - ADR documents backfill plan: create `life_areas` rows from distinct `category` values, assign deterministic colors, set `life_area_id` on existing activities
  - ADR explicitly states `category` is kept temporarily as deprecated compatibility field
  - ADR covers risks and mitigations (name uniqueness, color stability, client/server drift)

### P12-T02 - Update OpenAPI contracts with LifeArea schemas and endpoints

- Status: `done`
- Tags: `packages/contracts`, `openapi`, `api`
- Depends on: P12-T01
- Deliverables:
  - `LifeArea` schema in `openapi.yaml`: `{ id, userId, name, color?, sortOrder?, createdAt, updatedAt }`
  - New endpoints: `GET /life-areas` (list), `POST /life-areas` (create, idempotent by name), `GET /life-areas/{lifeAreaId}`
  - Updated `Activity` schema: add `lifeAreaId: string?` and optionally embedded `lifeArea: LifeArea?`; mark `category` as `deprecated: true`
  - Updated `CreateActivityRequest` and `UpdateActivityRequest` with `lifeAreaId?: string`
  - Updated `GET /activities` query params: add `lifeAreaId` filter
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes
  - `LifeArea` schema includes all fields from the ADR
  - `POST /life-areas` documents idempotent create-if-not-exists behavior
  - `category` field marked deprecated in Activity schemas
  - Activity list endpoint accepts `lifeAreaId` query parameter
  - Examples cover at least one success case per new endpoint

### P12-T03 - Add LifeArea domain type and update Activity type

- Status: `done`
- Tags: `packages/domain`, `domain`
- Depends on: P12-T01
- Deliverables:
  - `LifeArea` type in `packages/domain/src/types.ts`: `{ id, userId, name, color?, sortOrder?, createdAt, updatedAt }`
  - `Activity` type updated: add `lifeAreaId?: string`, keep `category?: string` with `@deprecated` JSDoc
  - Export `LifeArea` from package index
- Acceptance criteria:
  - `pnpm --filter @tldr/domain typecheck` passes
  - `pnpm --filter @tldr/domain test` passes (existing tests unbroken)
  - `LifeArea` type is exported and importable from `@tldr/domain`
  - `Activity.category` has `@deprecated` JSDoc annotation
  - `Activity.lifeAreaId` is optional string

### P12-T04 - DB migration: life_areas table + activities.life_area_id + backfill

- Status: `done`
- Tags: `apps/api`, `database`, `supabase`
- Depends on: P12-T01
- Deliverables:
  - Forward-only SQL migration creating `public.life_areas` table:
    - `id uuid pk default gen_random_uuid()`
    - `user_id uuid not null references auth.users(id) on delete cascade`
    - `name text not null` (trimmed, non-empty)
    - `color text` (palette key, optional)
    - `sort_order integer`
    - `created_at timestamptz default now()`, `updated_at timestamptz default now()`
  - Unique index on `(user_id, lower(trim(name)))` for case-insensitive per-user uniqueness
  - New column `activities.life_area_id uuid null references public.life_areas(id) on delete set null`
  - Index on `activities(user_id, life_area_id)`
  - Backfill logic: for each user, create `life_areas` row per distinct non-empty `category`, assign deterministic color, set `activities.life_area_id` for matching rows
  - RLS policies on `life_areas` (match existing activity RLS pattern)
  - Update `updated_at` trigger on `life_areas`
  - Update seed data to use life areas
- Acceptance criteria:
  - Migration applies cleanly via `pnpm --filter @tldr/api db:migrate` (forward-only)
  - `life_areas` table exists with correct schema and constraints
  - Unique index prevents duplicate area names per user (case-insensitive)
  - Existing activities with `category` values have `life_area_id` populated after backfill
  - Activities without `category` retain `life_area_id = null`
  - `category` column is NOT dropped (kept for transition)
  - Seed data creates life area rows and references them from activities
  - `db:reset` works cleanly on fresh database

### P12-T05 - Implement /life-areas API routes + update activities endpoints

- Status: `done`
- Tags: `apps/api`, `api`, `supabase`
- Depends on: P12-T02, P12-T03, P12-T04
- Deliverables:
  - New routes file: `apps/api/src/routes/life-areas.ts`
    - `GET /life-areas` — list life areas for authenticated user (paginated if applicable)
    - `POST /life-areas` — create-if-not-exists by name (idempotent); returns existing if name matches (case-insensitive, trimmed)
    - `GET /life-areas/{lifeAreaId}` — get single life area by ID
  - Updated `apps/api/src/routes/activities.ts`:
    - Accept `lifeAreaId` on create and patch, write to `life_area_id`
    - Support `lifeAreaId` query param on list endpoint for filtering
    - Continue to read/write `category` for backward compatibility
  - Updated `apps/api/src/lib/mappers.ts`:
    - Map `life_area_id` → `lifeAreaId` in Activity responses
    - Optionally embed `lifeArea` object in Activity responses (join from `life_areas`)
  - Register life-areas routes in app setup
- Acceptance criteria:
  - `pnpm --filter @tldr/api typecheck` passes
  - `pnpm --filter @tldr/api test` passes (existing + new tests)
  - `GET /life-areas` returns user-scoped life areas
  - `POST /life-areas` with existing name returns the existing area (idempotent)
  - `POST /life-areas` with new name creates and returns new area
  - `GET /life-areas/{id}` returns 404 for non-existent or other-user areas
  - Activities can be created/updated with `lifeAreaId`
  - `GET /activities?lifeAreaId=xxx` filters correctly
  - All endpoints require authentication
  - Drift check passes: `pnpm --filter @tldr/contracts validate`

### P12-T06 - Migrate mobile to life areas entity + Life Area dashboard screen

- Status: `done`
- Tags: `apps/mobile`, `ui`, `data`, `life-areas`, `navigation`
- Depends on: P12-T05
- Deliverables:
  - Data hooks:
    - `useLifeAreas()` hook (TanStack Query) fetching from `GET /life-areas`
    - `useLifeArea(lifeAreaId)` hook for single area
    - Update `useActivitiesByLifeArea` to group by `lifeAreaId` + fetched life area metadata instead of category strings
    - Graceful fallback: `lifeAreaId == null` → "Other"; missing life area → placeholder with fallback color
  - Create flow update:
    - In `CreateActivitySheet`, when user types a new area name: call `POST /life-areas` (idempotent) → get `lifeAreaId` → create activity with `lifeAreaId`
    - Existing "skip" behavior preserved (activity created with null `lifeAreaId`)
  - Edit flow update:
    - Replace free-text category editing with a picker: choose existing life area, create new one by name, or set to "None/Other" (null)
  - New screen: `apps/mobile/app/life-area/[id].tsx`
    - Hero: area name + color accent
    - Summary: simple presence framing (last touched across area, "touched this week" subtle)
    - Sections: activities in area grouped by state (Active / Ideas / Completed / Archived) with existing card components
    - Entry points: tapping a life area header on Overview / All Activities navigates here
  - Navigation updates: life area headers become tappable links
- Acceptance criteria:
  - Overview and All Activities grouping driven by `lifeAreaId` + `life_areas` metadata (not category strings)
  - Create flow still allows typing new area names (same UX, now backed by entity)
  - Edit flow uses picker for existing areas + inline create for new ones
  - Life Area dashboard screen exists at `app/life-area/[id].tsx` and is navigable
  - Dashboard shows activities grouped by state with area color accent
  - Fallback to "Other" for null/missing life area references
  - `pnpm --filter @tldr/mobile typecheck` passes

### P12-T07 - Update tests and seed data for life areas

- Status: `done`
- Tags: `apps/api`, `apps/mobile`, `packages/contracts`, `quality`
- Depends on: P12-T05, P12-T06
- Deliverables:
  - API route tests for `/life-areas` (list, create idempotent, get, 404 cases)
  - API tests for activity create/patch with `lifeAreaId` and list filtering by `lifeAreaId`
  - Mobile grouping logic tests updated for ID-based grouping model
  - Contracts validation passing with all new schemas/endpoints
  - Seed data updated if needed to ensure life areas are exercised across all screen states
- Acceptance criteria:
  - `pnpm --filter @tldr/api test` passes with new life area route tests
  - `pnpm --filter @tldr/contracts validate` passes
  - `pnpm --filter @tldr/domain typecheck` passes
  - `pnpm --filter @tldr/domain test` passes
  - `pnpm -r typecheck` passes
  - `pnpm -r test` passes
  - Life area CRUD is covered by at least: list, create, create-idempotent, get, get-404
  - Activity filtering by `lifeAreaId` is covered

## Phase 13 — Go Live (Tend Android APK)

> Reference: `LAUNCH_PLAN.md` for full context, `RUNBOOK.md` §11–14 for production ops.
> This phase has both **human-manual** tasks (infrastructure setup) and **agent** tasks (code changes).
> Human tasks provide configuration values that agent tasks consume via environment variables.
> Agent tasks can proceed independently — they reference env vars, not hardcoded values.

### P13-T01 - Provision remote Supabase project + configure Google Auth provider

- Status: `done`
- Tags: `infrastructure`, `human-manual`
- Depends on: none
- Owner: **Human**
- Deliverables:
  - Hosted Supabase project on supabase.com (free tier)
  - All migrations pushed to remote via `supabase db push`
  - Google Auth provider enabled in Supabase dashboard
  - Production values noted: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
- Acceptance criteria:
  - `supabase db push` succeeds and tables are visible in Supabase dashboard
  - Google provider is enabled in Authentication → Providers
  - Supabase redirect URL is noted (needed for Google Cloud Console)
- Steps: See `LAUNCH_PLAN.md` → "Infrastructure Setup" → §1

### P13-T02 - Configure Google OAuth credentials for Sign-In

- Status: `done`
- Tags: `infrastructure`, `human-manual`
- Depends on: P13-T01
- Owner: **Human**
- Deliverables:
  - OAuth 2.0 client created in Google Cloud Console (Web application type)
  - Supabase auth redirect URI added as authorized redirect
  - Client ID and secret added to Supabase Google provider config
  - OAuth consent screen in "Testing" mode with test user emails added
- Acceptance criteria:
  - Google Cloud Console shows the OAuth client with correct redirect URI
  - Supabase Google provider has the client ID and secret saved
  - Consent screen is in "Testing" mode (up to 100 test users)
- Steps: See `LAUNCH_PLAN.md` → "Infrastructure Setup" → §1 step 4

### P13-T03 - Deploy API to Railway

- Status: `done`
- Tags: `infrastructure`, `human-manual`
- Depends on: P13-T01
- Owner: **Human**
- Deliverables:
  - Railway project created, connected to GitHub repo
  - API service configured with correct build/start commands
  - All required env vars set (see `RUNBOOK.md` §11)
  - `/health` endpoint responds successfully
- Acceptance criteria:
  - `curl https://<railway-url>/health` returns 200
  - `/dev/auth` returns 404 or is not registered (confirming `NODE_ENV=production`)
  - Production API URL noted for mobile config
- Steps: See `LAUNCH_PLAN.md` → "Infrastructure Setup" → §2

### P13-T04 - Configure Expo for production builds + rename to Tend

- Status: `done`
- Tags: `apps/mobile`, `build`, `infrastructure`
- Depends on: none (uses env vars, not hardcoded values)
- Owner: **Agent**
- Deliverables:
  - `eas.json` with build profiles: `development`, `preview` (APK for sideloading), `production` (AAB for store, later)
  - `app.json` updated (or converted to `app.config.js`) with:
    - App name: "Tend"
    - Android package name (e.g., `com.tend.app`)
    - Deep link scheme: `tend`
    - `extra` block reading `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` from environment
  - `apps/mobile/lib/api-client.ts` updated to reliably read API URL from `Constants.expoConfig.extra.apiUrl` with localhost fallback for dev
  - User-facing app name references updated to "Tend"
- Acceptance criteria:
  - `eas.json` exists with `preview` profile that builds an APK (`buildType: "apk"` or `distribution: "internal"`)
  - App config provides `extra.apiUrl`, `extra.supabaseUrl`, `extra.supabaseAnonKey` from env vars
  - `api-client.ts` uses the configured API URL (not hardcoded localhost in production)
  - Deep link scheme `tend://` is configured in app config
  - App displays "Tend" as its name
  - `pnpm --filter @tldr/mobile typecheck` passes

### P13-T05 - Add Supabase Auth + Google Sign-In to mobile app

- Status: `done`
- Tags: `apps/mobile`, `auth`, `supabase`
- Depends on: P13-T04
- Owner: **Agent**
- Deliverables:
  - Dependencies added: `@supabase/supabase-js`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`
  - Supabase client module (`apps/mobile/lib/supabase.ts`):
    - Configured with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from app config
    - Uses `expo-secure-store` as storage adapter for session persistence
  - Auth context/provider (`apps/mobile/contexts/auth.tsx` or similar):
    - Tracks session state (loading, authenticated, unauthenticated)
    - Restores session from SecureStore on app launch
    - Listens to Supabase auth state changes
    - Exposes `session`, `user`, `signIn()`, `signOut()`, `isLoading`
  - Login screen (`apps/mobile/app/login.tsx` or equivalent):
    - Calm design matching Tend's visual language
    - Single "Sign in with Google" button
    - Uses `expo-auth-session` for browser-based Google OAuth → passes ID token to `supabase.auth.signInWithIdToken()`
    - Error state with gentle message and retry
    - Loading state during auth flow
  - Token integration with API client:
    - `api-client.ts` reads access token from Supabase session (replaces manual `_authToken` setter)
    - Token refresh handled automatically by Supabase client
  - Auth gating in root layout (`app/_layout.tsx`):
    - No session → show login screen
    - Valid session → show main app (tabs)
    - Loading state while checking session → show splash/loading
  - Logout:
    - Logout button accessible from the app (e.g., Overview header or temporary profile area)
    - Calls `supabase.auth.signOut()`, clears session, returns to login screen
  - Dev auth compatibility:
    - `useDevAuth` continues to work when `__DEV__` is true (local dev with `POST /dev/auth`)
    - Production path uses Supabase Auth exclusively
    - Both flows produce valid JWTs that the API middleware accepts
- Acceptance criteria:
  - App shows login screen when no session exists
  - "Sign in with Google" opens browser-based Google auth flow
  - After successful sign-in, app shows the main tabs with user's data
  - Session persists across app restarts (SecureStore)
  - Logout returns to login screen and clears session
  - API calls include the Supabase JWT as `Authorization: Bearer <token>`
  - Dev mode still works with `useDevAuth` (local API + test token)
  - `pnpm --filter @tldr/mobile typecheck` passes
  - No changes to API auth middleware, routes, contracts, or domain

### P13-T06 - First EAS Build → APK → install + smoke test

- Status: `done`
- Tags: `infrastructure`, `human-manual`
- Depends on: P13-T01, P13-T02, P13-T03, P13-T04, P13-T05
- Owner: **Human**
- Deliverables:
  - EAS CLI configured and authenticated (`eas login`)
  - Environment variables set for preview build (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`)
  - `eas build --platform android --profile preview` completes successfully
  - APK downloaded and installed on Android device
  - Smoke test passed:
    - App opens to login screen
    - Google Sign-In flow completes
    - Activities load (empty state, since production DB is fresh)
    - Create an activity → it persists
    - Kill and reopen app → session persists, data loads
    - Sign out → returns to login
- Acceptance criteria:
  - APK installs and runs on a real Android device
  - Full auth round-trip works (sign in → use app → sign out)
  - Data persists across app restarts
  - Security checklist in `RUNBOOK.md` §14 is verified
- Steps: See `LAUNCH_PLAN.md` → "Infrastructure Setup" → §3 (manual steps)

## Phase 14 - Settings + Fitbit Integration + In-App Feedback

> Phase goal: Add the first Settings screen, auto-import Fitbit workouts as touchpoints, and give beta testers a zero-friction feedback channel.
>
> Dependency note: Settings screen is shared infrastructure for Fitbit. Feedback is independent and should ship first (immediate beta value). Fitbit is a larger vertical slice with a human-manual prerequisite (Fitbit developer app registration).

### P14-T01 - Settings screen scaffold + navigation

- Status: `done`
- Tags: `apps/mobile`, `ui`, `navigation`
- Depends on: none
- Owner: **Agent**
- Deliverables:
  - New stack screen at `apps/mobile/app/settings.tsx`
  - Gear icon button in Overview header (top-right) that navigates to Settings
  - Settings screen layout with sections:
    - **Integrations** section header (empty state: "No integrations connected yet")
    - **Account** section with Sign Out button (relocate from current location)
    - **About** section with app version display
  - Back navigation to Overview
  - Follows existing design tokens and calm visual language
- Acceptance criteria:
  - Gear icon visible on Overview screen header
  - Tapping gear navigates to Settings screen
  - Sign Out works from Settings (same behavior as current location)
  - Back button returns to Overview
  - `pnpm --filter @tldr/mobile typecheck` passes

### P14-T02 - Feedback: DB table + migration

- Status: `done`
- Tags: `apps/api`, `database`, `migration`
- Depends on: none
- Owner: **Agent**
- Deliverables:
  - New migration creating `public.feedback` table:
    - `id uuid pk default gen_random_uuid()`
    - `user_id uuid not null references auth.users(id) on delete cascade`
    - `message text not null` (check constraint: trimmed, non-empty)
    - `screen_context text` (nullable — which screen the user was on)
    - `app_version text` (nullable)
    - `platform text` (nullable — android/ios/web)
    - `created_at timestamptz not null default now()`
  - Index on `(user_id, created_at)` for efficient querying
  - RLS enabled with user isolation policy (same pattern as all other tables — defense in depth even though API uses service role key)
  - `updated_at` trigger is NOT needed (feedback rows are write-once, never updated)
- Acceptance criteria:
  - Migration applies cleanly with `pnpm --filter @tldr/api db:migrate`
  - Table exists and accepts inserts via service role
  - RLS policy exists: `feedback_user_isolation` for `all` using `auth.uid() = user_id`
  - `pnpm --filter @tldr/api typecheck` passes

### P14-T03 - Feedback: OpenAPI contract + POST endpoint

- Status: `done`
- Tags: `packages/contracts`, `apps/api`, `api`
- Depends on: P14-T02
- Owner: **Agent**
- Deliverables:
  - OpenAPI spec updated with:
    - `POST /feedback` endpoint (authenticated, 201 response)
    - Request body schema: `{ message: string }` (required)
    - Server auto-populates: `user_id` from JWT, `created_at` from DB
    - Client sends optional metadata: `screen_context`, `app_version`, `platform`
  - Fastify route handler:
    - Validates JWT (existing auth middleware)
    - Inserts feedback row
    - Returns 201 with `{ id, createdAt }`
    - No read/list/delete endpoints
  - Integration test for POST /feedback (happy path + empty message rejection)
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes
  - `pnpm --filter @tldr/api typecheck` passes
  - `pnpm --filter @tldr/api test` passes
  - POST /feedback creates a row in the feedback table
  - Empty/whitespace-only messages are rejected with 400

### P14-T04 - Feedback: Draggable floating button + sheet (mobile)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `feature`
- Depends on: P14-T03
- Owner: **Agent**
- Deliverables:
  - `FeedbackButton` component:
    - Small circle with speech bubble icon
    - Default position: bottom-left (above tab bar, opposite FAB)
    - Draggable via pan gesture (React Native Gesture Handler or Animated API)
    - Snaps to nearest screen edge on release
    - Semi-transparent when idle (~40% opacity), full opacity on touch
    - Position persists for session (resets to default on app restart)
    - Rendered in root layout so it appears on all screens
    - Z-index below bottom sheets but above regular content
  - `FeedbackSheet` component (bottom sheet):
    - Multiline text input, placeholder: "What's on your mind?"
    - Send button (disabled when input empty)
    - Auto-captures: current route (from Expo Router), app version (from app config), platform (from `Platform.OS`)
    - On success: "Thanks!" toast, sheet dismisses, input clears
    - On failure: inline error "Couldn't send — try again?"
  - `useSubmitFeedback` mutation hook (TanStack Query):
    - Calls POST /feedback
    - No cache invalidation needed (no read queries)
  - API client method for `POST /feedback`
- Acceptance criteria:
  - Floating button visible on Overview, Shelf, Activity Detail, and Settings screens
  - Button is draggable and snaps to screen edges
  - Tapping opens feedback sheet
  - Submitting sends feedback to API and shows confirmation
  - Empty input cannot be submitted
  - Button does not interfere with FAB, tab bar, or bottom sheets
  - `pnpm --filter @tldr/mobile typecheck` passes

### P14-T05 - Fitbit: Register developer application (human-manual)

- Status: `todo`
- Tags: `infrastructure`, `human-manual`
- Depends on: none
- Owner: **Human**
- Deliverables:
  - Fitbit developer application registered at https://dev.fitbit.com/
  - OAuth 2.0 Application Type: "Server" (for Authorization Code Grant flow)
  - **Redirect URI**: Set to the mobile deep link `tend://fitbit-callback` (same pattern as Google Sign-In — the mobile app captures the redirect and sends the auth code to the API's `POST /fitbit/callback`). For local dev, use `exp://127.0.0.1:8081/--/fitbit-callback` or the Expo dev deep link equivalent.
  - Scopes requested: `activity` (for workout/exercise logs)
  - Credentials obtained: `FITBIT_CLIENT_ID`, `FITBIT_CLIENT_SECRET`
  - Also set `FITBIT_REDIRECT_URI` (the deep link URI matching the Fitbit developer console) in env
  - Environment variables added to:
    - Local `.env` for API development
    - Production environment (Railway or equivalent)
  - Document any Fitbit API rate limits or restrictions discovered during registration
- Acceptance criteria:
  - Fitbit OAuth client ID and secret are available in API environment
  - Redirect URI matches the mobile deep link scheme (NOT the API host — the mobile app intercepts the redirect)
  - `activity` scope is enabled for the application
- Notes:
  - Fitbit uses OAuth 2.0 Authorization Code Grant (similar to Google Calendar flow)
  - **Important**: The redirect flow is: browser → Fitbit consent → redirect to `tend://fitbit-callback?code=...` → mobile app extracts code → mobile sends code to `POST /fitbit/callback` on the API. This matches the Google Calendar pattern where `POST /calendar/callback` receives the code from the mobile app, not from a browser redirect.
  - Rate limits: Fitbit allows 150 API requests per user per hour — polling recent workouts on app open is well within this
  - Research item: Document the Fitbit activity type taxonomy for future multi-activity mapping consideration

### P14-T06 - Fitbit: DB tables + migration (tokens + integration config)

- Status: `done`
- Tags: `apps/api`, `database`, `migration`
- Depends on: none
- Owner: **Agent**
- Deliverables:
  - New migration creating:
    - **ALTER TYPE `touchpoint_source` ADD VALUE `'fitbit'`** — extends the existing Postgres enum so touchpoints can have `source = 'fitbit'`. This must appear before any INSERT that uses the new value. Note: `ALTER TYPE ... ADD VALUE` can run inside a transaction in Postgres 12+, which Supabase uses, so a standard migration file works.
    - `public.fitbit_tokens` table:
      - `user_id uuid pk references auth.users(id) on delete cascade`
      - `access_token text not null`
      - `refresh_token text not null`
      - `fitbit_user_id text not null` (Fitbit's user identifier)
      - `scope text not null`
      - `token_type text not null default 'Bearer'`
      - `expiry_date timestamptz not null`
      - `created_at timestamptz not null default now()`
      - `updated_at timestamptz not null default now()`
    - `public.fitbit_integrations` table:
      - `user_id uuid pk references auth.users(id) on delete cascade`
      - `target_activity_id uuid not null references public.activities(id) on delete cascade`
      - `last_synced_at timestamptz` (nullable — null means never synced)
      - `created_at timestamptz not null default now()`
      - `updated_at timestamptz not null default now()`
    - Add nullable `external_id text` column to `public.touchpoints` table
    - Add partial unique index on `touchpoints(activity_id, external_id)` WHERE `external_id IS NOT NULL` (dedup)
  - `updated_at` triggers for both new tables (same pattern as existing tables)
  - RLS enabled on both new tables with user isolation policies (same pattern as `google_calendar_tokens` and all other tables — defense in depth)
  - **No** `updated_at` trigger on `touchpoints.external_id` — it's immutable post-creation
- Acceptance criteria:
  - Migration applies cleanly with `pnpm --filter @tldr/api db:migrate`
  - `SELECT 'fitbit'::touchpoint_source` succeeds (enum value exists)
  - Tables exist and accept inserts via service role
  - RLS policies exist on both `fitbit_tokens` and `fitbit_integrations`
  - Partial unique index on touchpoints prevents duplicate external_id per activity
  - Existing touchpoints (with null external_id) are unaffected by the index
  - `pnpm --filter @tldr/api typecheck` passes

### P14-T07 - Fitbit: Domain updates + API mapper/route adjustments (touchpoint source + externalId)

- Status: `done`
- Tags: `packages/domain`, `domain`, `apps/api`
- Depends on: none
- Owner: **Agent**
- Deliverables:
  - **Domain type changes** (`packages/domain/src/types.ts`):
    - Update `TouchpointSource` union type to include `"fitbit"`: `"manual" | "mva" | "agent" | "fitbit"`
    - Add optional `externalId?: string` to the `Touchpoint` interface
  - **Domain helper** (`packages/domain/src/fitbit.ts` or similar):
    - `formatFitbitWorkoutNote(durationMinutes: number, activityType: string): string`
    - Returns human-readable format: "35 min Run", "1h 15 min Bike Ride", "20 min Yoga"
    - Duration formatting: minutes for < 60, "Xh Ym" for >= 60
    - Export from package index
  - **Domain tests** for new source type validation and note formatting
  - **API mapper update** (`apps/api/src/lib/mappers.ts`):
    - Add `external_id: string | null` to `TouchpointRow` interface
    - Update `mapTouchpoint` to map `external_id` → `externalId` (omit if null, same pattern as `note`)
  - **API route update** (`apps/api/src/routes/touchpoints.ts`):
    - Add `"fitbit"` to the hardcoded `validSources` array (line 61) so the API accepts `source: "fitbit"` on POST /touchpoints
    - Accept optional `externalId` on POST /touchpoints (passed to `insert` as `external_id`)
    - Add `externalId` to the PATCH rejection list (immutable post-creation, same as `source` and `activityId`)
  - **Fitbit config** (`apps/api/src/config.ts`):
    - Add `fitbit` section: `clientId`, `clientSecret`, `redirectUri` from env vars (`FITBIT_CLIENT_ID`, `FITBIT_CLIENT_SECRET`, `FITBIT_REDIRECT_URI`)
    - Add `isFitbitConfigured()` helper (same pattern as `isGoogleCalendarConfigured()`)
- Acceptance criteria:
  - `"fitbit"` is a valid touchpoint source in domain types
  - `formatFitbitWorkoutNote` produces correct output for various durations and types
  - Existing touchpoint validation still works for manual/mva/agent sources
  - `mapTouchpoint` includes `externalId` when present
  - POST /touchpoints accepts `source: "fitbit"` and optional `externalId`
  - PATCH /touchpoints rejects `externalId` changes with 400
  - `isFitbitConfigured()` returns true only when both client ID and secret are set
  - `pnpm --filter @tldr/domain typecheck` passes
  - `pnpm --filter @tldr/domain test` passes
  - `pnpm --filter @tldr/api typecheck` passes

### P14-T08 - Fitbit: OpenAPI contract updates

- Status: `done`
- Tags: `packages/contracts`, `openapi`
- Depends on: P14-T07
- Owner: **Agent**
- Deliverables:
  - OpenAPI spec updated with:
    - `TouchpointSource` enum updated: add `"fitbit"` → `[manual, mva, agent, fitbit]`
    - `Touchpoint` schema: add optional `externalId` field (`type: string`, nullable, read-only in response)
    - `CreateTouchpointRequest` schema: add optional `externalId` field (`type: string`) — used by the sync service when creating Fitbit-sourced touchpoints
    - New `Fitbit` tag for grouping
    - New endpoints:
      - `GET /fitbit/consent-url` — Returns Fitbit OAuth consent URL (same pattern as `GET /calendar/consent-url`)
      - `POST /fitbit/callback` — Exchange auth code for tokens (same pattern as `POST /calendar/callback`)
      - `GET /fitbit/status` — Connection status: `{ connected, fitbitUserId?, lastSyncedAt?, targetActivityId? }`
      - `POST /fitbit/disconnect` — Remove Fitbit connection and integration config
      - `POST /fitbit/sync` — Trigger manual sync, returns `{ synced, alreadyImported, lastSyncedAt }`
      - `GET /fitbit/integration` — Get current integration config (target activity ID, last synced)
      - `PUT /fitbit/integration` — Set/update target activity ID, request body: `{ targetActivityId: string }`
    - Response schemas for each endpoint
    - Error responses: 401 (unauth), 400 (missing config/invalid activity), 404 (Fitbit not connected), 503 (Fitbit credentials not configured)
  - Contract validation passes
- Acceptance criteria:
  - `pnpm --filter @tldr/contracts validate` passes
  - All new endpoints documented with request/response schemas and at least one example each
  - `TouchpointSource` enum includes `"fitbit"` across all schemas that reference it
  - `Touchpoint` response schema includes optional `externalId`
  - `CreateTouchpointRequest` includes optional `externalId`
  - Fitbit endpoint patterns are consistent with existing Calendar endpoint patterns

### P14-T09 - Fitbit: OAuth API routes (consent, callback, status, disconnect)

- Status: `done`
- Tags: `apps/api`, `api`, `integration`
- Depends on: P14-T06, P14-T07, P14-T08
- Owner: **Agent**
- Deliverables:
  - Fitbit OAuth service module (`apps/api/src/lib/fitbit.ts` — mirroring `apps/api/src/lib/google-calendar.ts`):
    - `buildFitbitConsentUrl()`: Generates Fitbit OAuth2 authorization URL with `activity` scope, using `config.fitbit.redirectUri`
    - `exchangeFitbitCodeForTokens(userId, code)`: Exchange auth code for tokens, upsert into `fitbit_tokens`
    - `getFitbitStatus(userId)`: Returns `{ connected, fitbitUserId?, lastSyncedAt?, targetActivityId? }`
    - `disconnectFitbit(userId)`: Deletes `fitbit_tokens` + `fitbit_integrations` rows
    - `getValidFitbitAccessToken(userId)`: Gets valid access token, refreshes if expired (same pattern as Google Calendar's `getValidAccessToken`)
  - Fitbit route file (`apps/api/src/routes/fitbit.ts` — mirroring `apps/api/src/routes/calendar.ts`):
    - `GET /fitbit/consent-url`: Uses `isFitbitConfigured()` guard → 503 if unconfigured
    - `POST /fitbit/callback`: Exchanges code → stores tokens
    - `GET /fitbit/status`: Returns connection state
    - `POST /fitbit/disconnect`: Removes all Fitbit data for user
  - Register fitbit routes in `apps/api/src/server.ts` (`registerRoutes`)
  - Graceful degradation: If `FITBIT_CLIENT_ID` / `FITBIT_CLIENT_SECRET` not configured, consent-url returns 503, other endpoints return appropriate errors
  - Integration tests for OAuth flow (mock Fitbit token endpoint)
- Acceptance criteria:
  - Consent URL generates valid Fitbit OAuth redirect with `activity` scope
  - Callback stores tokens correctly in `fitbit_tokens`
  - Status returns accurate connection state (including joined data from `fitbit_integrations`)
  - Disconnect removes all Fitbit data for user (both tables)
  - Missing env vars result in 503 (not 500)
  - Routes registered and accessible
  - `pnpm --filter @tldr/api typecheck` passes
  - `pnpm --filter @tldr/api test` passes

### P14-T10 - Fitbit: Integration config API routes

- Status: `done`
- Tags: `apps/api`, `api`
- Depends on: P14-T09
- Owner: **Agent**
- Deliverables:
  - `GET /fitbit/integration`: Returns current integration config (target activity ID, last synced)
  - `PUT /fitbit/integration`: Sets or updates the target activity ID
    - Validates that the activity exists, belongs to the user, and is in `active` state
    - Upserts into `fitbit_integrations`
  - Returns 404 if Fitbit is not connected
- Acceptance criteria:
  - Can set and update target activity
  - Invalid activity ID returns 400
  - Non-existent Fitbit connection returns 404
  - `pnpm --filter @tldr/api typecheck` passes
  - `pnpm --filter @tldr/api test` passes

### P14-T11 - Fitbit: Sync logic (poll workouts, deduplicate, create touchpoints)

- Status: `done`
- Tags: `apps/api`, `api`, `integration`, `domain`
- Depends on: P14-T10
- Owner: **Agent**
- Deliverables:
  - Fitbit sync service/module (`apps/api/src/lib/fitbit-sync.ts` or similar):
    - Fetches recent workouts from Fitbit API (`GET /1/user/-/activities/list.json` with `afterDate` parameter)
    - **Sync window logic**: Use `last_synced_at - 1 day` as `afterDate` when `last_synced_at` exists (overlap buffer catches late-posted workouts); fall back to 7 days for initial sync when `last_synced_at` is null
    - For each workout: checks if `external_id` (Fitbit log ID) already exists as a touchpoint on the target activity
    - Creates new touchpoints for workouts not yet imported:
      - `timestamp`: workout start time
      - `note`: formatted via `formatFitbitWorkoutNote()` from `@tldr/domain` (e.g., "35 min Run")
      - `source`: `"fitbit"`
      - `external_id`: Fitbit activity log ID (string)
    - Updates `last_synced_at` on `fitbit_integrations`
    - Updates `last_touched_at` on the target activity if new touchpoints were created (same pattern as `POST /touchpoints` route)
    - Handles token refresh transparently (if access token expired, refresh and retry once)
    - **Graceful disconnection**: If Fitbit returns 401 after refresh attempt (user revoked access on fitbit.com), log and return an error result — do NOT auto-disconnect (let the user decide)
  - `POST /fitbit/sync` route:
    - Triggers sync for the authenticated user
    - Returns `{ synced: number, alreadyImported: number, lastSyncedAt: string }`
    - Returns 400 if no integration configured (no target activity set)
    - Returns 404 if Fitbit not connected
    - Returns 502 if Fitbit API is unreachable or returns errors (after retry)
  - Integration tests (mock Fitbit workout API responses):
    - Happy path: new workouts are imported
    - Dedup: already-imported workouts are skipped
    - Token refresh: expired token triggers refresh and retries
    - Empty response: no workouts to import → returns `{ synced: 0, alreadyImported: 0 }`
- Acceptance criteria:
  - New Fitbit workouts create touchpoints with correct data
  - Already-imported workouts are skipped (dedup by external_id)
  - Token refresh works when access token is expired
  - Sync result accurately reports counts
  - `last_touched_at` on activity is updated when new touchpoints are created
  - Uses smart sync window (not always 7 days)
  - `pnpm --filter @tldr/api typecheck` passes
  - `pnpm --filter @tldr/api test` passes
- Notes:
  - **Known edge case**: If the user changes the target activity from A to B, old Fitbit touchpoints remain on A. If the same workout's external_id doesn't exist on B, it will be re-imported to B. This is acceptable for MVP (one-to-one mapping, infrequent activity changes). Document in handoff.
  - Fitbit rate limit is 150 req/user/hour. Each sync uses 1-2 requests (workout fetch + optional token refresh). Well within limits even with aggressive manual syncing.

### P14-T12 - Fitbit: Settings UI — connection card + activity picker (mobile)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `feature`
- Depends on: P14-T01, P14-T11
- Owner: **Agent**
- Deliverables:
  - Fitbit integration card in Settings → Integrations section:
    - **Disconnected state:** "Fitbit" label + "Connect" button. Tapping opens Fitbit OAuth in system browser.
    - **Connected state:** "Fitbit" label + green "Connected" badge + Fitbit user ID or "Connected" + "Disconnect" button
    - Activity picker (shown when connected):
      - Label: "Import workouts to:"
      - Dropdown/picker showing user's `active` activities
      - Currently selected activity highlighted
      - Changing selection calls `PUT /fitbit/integration`
    - Sync status: "Last synced: [relative time]" + "Sync now" button
    - "Sync now" triggers `POST /fitbit/sync`, shows brief loading state, updates "Last synced"
    - Disconnect button with confirmation: "Disconnect Fitbit? Future workouts won't be imported. Your existing touchpoints will stay."
  - API client methods for all Fitbit endpoints
  - TanStack Query hooks: `useFitbitStatus`, `useFitbitIntegration`, `useFitbitSync`, `useConnectFitbit`, `useDisconnectFitbit`, `useUpdateFitbitIntegration`
  - Deep link handling for Fitbit OAuth callback (similar to Google auth pattern)
- Acceptance criteria:
  - Can connect Fitbit from Settings (OAuth flow completes)
  - Can select target activity from picker
  - "Sync now" triggers sync and shows result
  - Can disconnect Fitbit with confirmation
  - Connection status updates correctly after connect/disconnect
  - `pnpm --filter @tldr/mobile typecheck` passes

### P14-T13 - Fitbit: Activity detail — connection badge + sync button (mobile)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `feature`
- Depends on: P14-T12
- Owner: **Agent**
- Deliverables:
  - On the Activity Detail screen, when the activity is the Fitbit integration target:
    - Small "Fitbit connected" badge in the hero zone (below life area badge, subtle)
    - Badge uses a muted Fitbit-brand color or the app's existing integration styling
    - Small sync icon/button next to the badge: tap triggers `POST /fitbit/sync`
    - Brief loading state on sync, then "Synced" confirmation
    - "Last synced: [relative time]" shown near the badge
  - Fitbit-sourced touchpoints in the timeline show a "fitbit" source badge (consistent with existing manual/mva/agent styling)
  - When the activity is NOT the Fitbit target, no badge or sync button shown
  - Query: `useFitbitIntegration` hook (already built in P14-T12) provides target activity ID for comparison
- Acceptance criteria:
  - Fitbit badge visible only on the connected activity's detail screen
  - Sync button triggers sync and shows feedback
  - Fitbit touchpoints display "fitbit" source badge in timeline
  - Non-connected activities show no Fitbit UI
  - `pnpm --filter @tldr/mobile typecheck` passes

### P14-T14 - Fitbit: Auto-sync on app open (mobile)

- Status: `done`
- Tags: `apps/mobile`, `feature`
- Depends on: P14-T12
- Owner: **Agent**
- Deliverables:
  - App-level effect (in root layout or auth provider) that:
    - Checks if Fitbit is connected and integration is configured
    - On app open / foreground resume, triggers `POST /fitbit/sync` silently
    - Fires at most once per app session (or at most once per 15 minutes to avoid excessive polling)
    - Failures are completely silent (no error banners, no toasts — it'll sync next time)
    - Invalidates relevant TanStack Query caches after sync (touchpoints for the target activity)
  - Uses `AppState` listener for foreground detection
- Acceptance criteria:
  - Fitbit sync fires automatically when app opens (if connected + configured)
  - No visible UI during auto-sync (silent background operation)
  - Sync failures are swallowed silently
  - New touchpoints appear in the target activity's timeline after auto-sync
  - Does not fire more than once per 15-minute window
  - `pnpm --filter @tldr/mobile typecheck` passes

## Phase 15 - Life Area Visualization

Scope: Implement the "Where you've been lately" visualization per `docs/life-area-visualization-spec.md` and `docs/life-area-visualization-implementation-plan.md`. One card on Overview with non-overlapping, size-weighted circles (one per life area), tap to navigate. No new API; layout and rendering as in ADR-0019.

### P15-T01 - Life area weight computation (from Overview data)

- Status: `done`
- Tags: `apps/mobile`, `lib`, `life-area-viz`
- Depends on: none (uses existing `useActiveActivitiesByLifeArea` and `LifeAreaGroup`)
- Deliverables:
  - Function to compute per-life-area weight from `LifeAreaGroup[]` (e.g. in `apps/mobile/lib/weight-from-life-areas.ts` or extend `life-areas` lib). Formula: monotonic in recency (e.g. `max(0, 8 - daysSinceLastTouch)` or inverse decay). Minimum weight for "quiet" areas so they still get a small radius.
  - Unit tests for weight output (no UI).
- Acceptance criteria:
  - Weights are deterministic and monotonic in "more recent → larger."
  - No new API or contract changes. `pnpm --filter @tldr/mobile typecheck` and tests pass.

### P15-T02 - Circle packing layout (pure function)

- Status: `done`
- Tags: `apps/mobile`, `lib`, `life-area-viz`
- Depends on: P15-T01
- Deliverables:
  - `apps/mobile/lib/circle-packing.ts`: `packCircles(radii: number[], options?: { maxRadius, padding })` returning `{ x, y, r }[]` centered and scaled to fit. No overlap; largest circle placed first, then each next tangent to two existing or boundary.
  - Unit tests: no overlapping circles, output bounded, centroid at origin (or documented center).
- Acceptance criteria:
  - Layout is pure and testable. `pnpm --filter @tldr/mobile typecheck` and tests pass.

### P15-T03 - LifeAreaVisualization component (SVG circles + tap + empty state)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `life-area-viz`
- Depends on: P15-T02
- Deliverables:
  - Add `react-native-svg` to mobile app.
  - New component `LifeAreaVisualization`: accepts items `{ id, name, color, x, y, r }[]`, renders SVG circles with life area colors; tap → `onSelect(id)`; title "Where you've been lately", optional subtitle; empty state "Touch activities to see them here" when no items.
  - Use existing `resolveLifeAreaColor` / LifeAreaGroup color; no numbers on shapes.
- Acceptance criteria:
  - Component renders circles without overlap; tap navigates (caller provides handler). Empty state shows when items length is 0. `pnpm --filter @tldr/mobile typecheck` passes.

### P15-T04 - Overview integration (card + data wiring)

- Status: `done`
- Tags: `apps/mobile`, `overview`, `life-area-viz`
- Depends on: P15-T03
- Deliverables:
  - On Overview (`apps/mobile/app/(tabs)/index.tsx`), add a card (e.g. after "This Week" / "What's Next?", before life area sections) containing `LifeAreaVisualization`.
  - Wire: `useActiveActivitiesByLifeArea()` → compute weights (P15-T01) → pack circles (P15-T02) → pass to component. Tap → `router.push(\`/life-area/${id}\`)`. Handle single-area and no-data cases.
- Acceptance criteria:
  - Card visible on Overview; circles reflect recent activity; tap goes to life area detail; empty state when no areas or no touches. `pnpm --filter @tldr/mobile typecheck` passes.

## Phase 16 - Touchpoint Delete + Objective-Completion Touchpoint

Scope: Allow deleting touchpoints (accidental adds, and to support removing the auto-created touchpoint when un-completing an objective). When an objective is marked complete, auto-create a touchpoint tied to that objective; when un-marked, remove that touchpoint. Objective delete keeps the touchpoint (set objective_id to null per product decision).

### P16-T01 - ADR: Allow touchpoint delete + objective-completion touchpoint

- Status: `done`
- Tags: `docs`, `architecture`
- Depends on: none
- Deliverables:
  - Amend ADR-0009 (or add ADR-0020): Allow DELETE for touchpoints. Rationale: accidental adds need removal; objective-completion touchpoint must be removable when user un-completes.
  - Document: touchpoints may have optional `objective_id` (FK to objectives, ON DELETE SET NULL). When an objective is deleted, its completion touchpoint remains with objective_id cleared.
  - Document new source `"objective"` for auto-created completion touchpoints; at most one touchpoint per objective (the one created on complete).
- Acceptance criteria:
  - DECISIONS.md updated; future implementers have clear rationale and constraints.

### P16-T02 - Touchpoint DELETE: DB migration + OpenAPI + API

- Status: `done`
- Tags: `apps/api`, `packages/contracts`, `database`, `api`
- Depends on: P16-T01
- Deliverables:
  - Migration: drop trigger `trg_touchpoints_prevent_delete` on touchpoints (so DELETE is allowed at DB level).
  - OpenAPI: Change `DELETE /touchpoints/{touchpointId}` to return 204 on success; document 401, 404.
  - API: Implement DELETE handler — verify ownership (user_id), delete row, then recompute activity `last_touched_at` (max timestamp of remaining touchpoints for that activity, or null if none).
  - Integration test: DELETE touchpoint returns 204, row removed, activity last_touched_at updated when deleted was latest.
- Acceptance criteria:
  - Migration applies cleanly with `db:migrate`. DELETE succeeds; activity last_touched_at correct after delete.
  - `pnpm --filter @tldr/contracts validate` and `pnpm --filter @tldr/api test` pass.

### P16-T03 - Touchpoint objective_id + source "objective": DB + domain + contract

- Status: `done`
- Tags: `apps/api`, `packages/domain`, `packages/contracts`, `database`
- Depends on: P16-T02
- Deliverables:
  - Migration: add `objective_id uuid null references public.objectives(id) on delete set null` to touchpoints; add partial index on `touchpoints(objective_id)` where `objective_id is not null`. ALTER TYPE touchpoint_source ADD VALUE `'objective'`.
  - Domain: Add `"objective"` to TouchpointSource; add optional `objectiveId?: string` to Touchpoint type. Export from package index.
  - OpenAPI: TouchpointSource enum add `objective`; Touchpoint schema add optional `objectiveId`; CreateTouchpointRequest add optional `objectiveId` (for API use when creating completion touchpoints).
  - API mapper: map `objective_id` ↔ `objectiveId`; touchpoints route: accept optional `objectiveId` on POST, add `"objective"` to validSources.
- Acceptance criteria:
  - Migration applies forward-only. Domain and contract validate. POST /touchpoints accepts source "objective" and optional objectiveId.
  - `pnpm --filter @tldr/domain typecheck` and `pnpm --filter @tldr/contracts validate` and `pnpm --filter @tldr/api typecheck` pass.

### P16-T04 - Objective complete → create touchpoint; un-complete → delete touchpoint (API)

- Status: `done`
- Tags: `apps/api`, `api`
- Depends on: P16-T03
- Deliverables:
  - In objectives PATCH handler: when status transitions to `"completed"`, after updating the objective create a touchpoint: same activity_id, user_id, source `"objective"`, objective_id = objectiveId, timestamp = objective's completed_at (or now), note optional (e.g. empty or "Objective completed"). Update activity last_touched_at per existing rule.
  - When status transitions from `"completed"` to `"open"`: find touchpoint by objective_id (and activity_id, user_id), delete that touchpoint (reuse DELETE logic), then recompute activity last_touched_at.
  - Enforce at most one completion touchpoint per objective (e.g. before create, check no existing touchpoint with this objective_id; or rely on single transition-to-completed per objective).
  - API tests: complete objective creates touchpoint with source objective; un-complete removes it and updates last_touched_at.
- Acceptance criteria:
  - Marking objective complete creates one touchpoint with source "objective" and objectiveId set; un-marking removes it. Activity last_touched_at correct in both directions.
  - `pnpm --filter @tldr/api test` passes.

### P16-T05 - Mobile: delete touchpoint (client + UI)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `touchpoints`
- Depends on: P16-T02
- Deliverables:
  - API client: add `deleteTouchpoint(touchpointId: string)` calling DELETE /touchpoints/:id.
  - Hook: `useDeleteTouchpoint(activityId: string)` mutation — invalidate touchpoint list and activity detail for that activity on success; optimistic remove with rollback on error.
  - UI: Add "Remove" or "Delete" affordance (e.g. in touchpoint edit sheet or long-press context). Confirmation dialog with calm, honest copy before delete.
- Acceptance criteria:
  - User can delete a touchpoint from the timeline (with confirmation). Timeline and activity lastTouchedAt update correctly. Failed delete shows error and restores state.
  - `pnpm --filter @tldr/mobile typecheck` passes.

## Phase 17 - Life Area Chart Filter

### P17-T01 - Life area chart filter (icon + sheet)

- Status: `done`
- Tags: `apps/mobile`, `ui`, `overview`
- Depends on: P15-T04
- Deliverables:
  - Overview: session state for "included in chart" life area IDs (Set or equivalent). Default: all areas included.
  - Visualization card: small filter affordance (icon or "Adjust chart" link) — top-right of card or next to subtitle. No always-visible chips.
  - Bottom sheet (mobile) / popover (web): "Show in chart" (or similar title). One row per life area (name + color accent) with toggle/checkbox. On = included, off = excluded. All on by default. Closing sheet applies selection; chart updates when toggles change.
  - When computing `lifeAreaVizItems`, filter `areas` by included set before `lifeAreaGroupsToWeights` + `packCircles`. Excluded areas omitted from viz only; life area sections below unchanged.
  - If all areas excluded: show same empty state as no areas; session state can remain (no special "all off" persistence).
  - Optional: subtitle or hint when any area excluded (e.g. "Excluding Work"). See PRD addendum.
- Acceptance criteria:
  - Tapping filter control opens sheet; toggling areas updates chart immediately; closing sheet keeps selection. No chips on card when closed.
  - Excluded areas disappear from circles; remaining circles repack with correct relative weights. Sections below viz unchanged.
  - Filter state resets on app restart (session-only).
  - `pnpm --filter @tldr/mobile typecheck` passes.

## Workflow Rules for Agents

- Start only one ticket at a time in sequential mode.
- Update ticket status as soon as work starts/pauses/completes.
- If blocked, set status to `blocked` and write the blocker clearly.
- **Human-manual tickets**: Agents should skip these. They are tracked here for sequencing visibility but are executed by the human developer.
- At completion, attach:
  - files changed
  - tests run
  - known follow-ups (if any)

