# V1 Application Blueprint: Personal Continuity + Re-Entry System

A calm, anti-guilt continuity hub for solo users, blending gentle activity tracking, objective achievement, and idea incubation—all with a modern API-first backend and built for AI and cross-device flexibility from the start.

---

## How to read this document

This file has two distinct sections with different reading purposes:

1. **Philosophy and core design** (everything up to the Phase 7 Addendum) — the permanent product vision: goals, anti-patterns, UX principles, data model philosophy, and feature intent. **Always read this section when doing product or UX work.** It defines the "why" and the design constraints that don't expire.

2. **Implemented-spec addendums** (Phase 7 Addendum and everything below) — narrate what was built in each phase and why design decisions were made at the time. This is historical context for understanding how the product evolved; it is **not the current source of truth** for what the app does today. For current state, read `PRODUCT_STATE.md`. For future direction, read `ROADMAP.md`.

**Agent shortcut:** For ideation or UX work, read sections 1 through "Phase 7 Addendum" and then read `PRODUCT_STATE.md`. Skip the addendum sections unless you need historical context.

---

## Goals

### Business Goals

* Validate a solo-user continuity system with an anti-guilt, gentle re-engagement philosophy

* Establish API-first technical foundation for both direct use and autonomous agent/AI integration

* Achieve >80% weekly active usage in the first 30 days, even as scope expands to backend/API and objectives

### User Goals

* Re-enter neglected or shelved activities without stress, pressure, or punitive design

* Effortlessly track "touchpoints" and reflect on activity logs, without having to remember everything

* Manage not just recurring activities (e.g., Exercise, Guitar) but also promote ideas/projects from shelf to active and celebrate completion

### Non-Goals

* Enforce rigid habits, productivity streaks, or gamification

* Build social, sharing, or leaderboard features

* Complex analytics or goal-planning wizards

---

## Key User Stories

**Primary Persona: Creative Knowledge Worker**

* As a user, I want a single system that gently reminds me what's coming up, what I've recently touched, and what's gone quiet, focused on *active* activities.

* As a user, I want to easily move ideas/projects from "shelf" to "active," and mark them complete or archive when I'm done—with full activity logs.

* As a user, I want to have both quick MVAs (minimum viable actions) for continuity and deeper objectives ("quests") to check off in each activity.

* As a user, I want to log touchpoints with notes, especially for ongoing projects, to see my progression over time.

* As a user, I want to access and update my activities via API/voice/AI agents eventually.

* As a user, I need all navigation, confirmation, and completion flows to feel calm, optional, and dismissable.

---

## Functional Requirements

### **Activity Lifecycle Management**

* **States:** All activities must support four main states:

  * **Idea/Shelf:** Not active but visible, can log new touchpoints/notes and promote to Active at any time

  * **Active:** Included in Continuity Overview and tracked for inactivity ("gently inactive" cues)

  * **Completed:** Marked finished and archived from Active

  * **Archived/Shelved:** Can store completed (or paused) activities for reflection or later reactivation

* **CRUD Operations:** Create, edit, delete, and state-transition for activities and all related data

### **Objective System**

* Define, edit, complete, and archive Objectives ("quests") *distinct from MVAs* per activity

* View full list of objectives with completion state in Activity Detail screen

* Ability to review archived/completed objectives and optionally hide them

### **Touchpoints with Notes**

* Mark activity "touched" by:

  * Completing an MVA

  * Logging manual entry (with optional note, e.g., "resumed project, updated README")

* Store timestamp and notes per touchpoint in activity log

### **Continuity Overview + Navigation**

* **Overview Screen:**

  * Filters to *Active* activities only for "Recently Active" and "Gently Inactive"

  * Dismissable MVA actions for each gently inactive activity

  * *(Google Calendar / upcoming events are not in the current product plan; see ROADMAP for possible future integration.)* (never forced, always optional)

* **Shelf/Idea View:**

  * View, edit, and touch "shelved" ideas/projects

  * Add notes and touchpoints without activating

* **Activity Detail View:**

  * Historical log of all touchpoints and notes

  * Current and completed objectives

  * Quick add for new objectives or notes

  * Option to archive/re-activate activity and objectives

---

## Technical Architecture

### **Backend/API**

* **Platform:** Simple backend (Firebase, Supabase, or custom Node/Postgres) from day one

* **API-First:** REST or GraphQL interface designed for both app UI and AI/agent access (voice/chat/AISDK-ready)

* **Documentation:** API endpoints well-documented for machine comprehension, supporting OpenAPI schema or similar

* **Authentication:** Secure mechanism (OAuth2 or token-based) supporting both human and agent access

* **Device Sync:** Not in MVP, but architecture (IDs, timestamps, user/session management) prepared for phase 2

* **Touchpoint, Objective, and Activity Models:** Support multiple states, logs, and timestamped notes

### **Frontend**

* **React Native + Expo** for mobile/web parity

* **Local-first UX:** All UI responsive to offline/online state; queued sync for backend

* **Gentle, Uniform UI:** Consistent navigation (Overview → Activity Detail ↔ Shelf), accessibility, and non-punitive language throughout

---

## User Experience Flows

### **Overview Screen**

1. **Recently Active:** Quick reassurance list ("touched in last X days") — only active activities

  * For each activity, show: objectives completed *this week* (e.g., "✓ 2 completed this week")

  * Display next 1-2 available objectives if defined (respects sequential ordering)

2. **Gently Inactive:** Calm, neutral list (e.g., "Quiet lately"), tap expands to dismissable list of MVAs

3. **Navigation Buttons:**

  * "Ideas/Shelf" (view and edit shelved/idea activities)

  * "All Activities" (archive/review, sort, filter)

4. **MVA Interaction:** Selecting MVA is optional and dismissable; marks as touched if completed

5. **Add Activity:** Quick button, supports all lifecycle states at creation (Idea, Active, etc.)

### **Activity Detail Screen**

* **Header:** Activity state (Active, Idea, Completed), last touched, category

* **Objective Section:**

  * List open objectives with status ("In progress," "Complete—hide/show")

  * Add/check off objective, archive completed with option to hide

* **Touchpoint Log:**

  * Timeline of all touch events, each with optional user note ("wrote chapter outline")

  * Quick add: Mark as touched and attach note in one UI

* **State Management:**

  * Move activity between Idea/Shelf, Active, Completed—log transition events

  * Archive/unarchive objectives and touchpoints

### **Shelf/Ideas Screen**

* Filtered view—shows only activities in Idea/Shelf state

* Can add/edit activities, log new touchpoints/notes, or "graduate" to active

* No MVAs required, but user can brainstorm and capture re-entry ideas

---

## Success Metrics

### **User-Centric**

* **Objectives Completed:** Track number, categories, and frequency per user

* **Shelf → Active Graduation Rate:** Track how often users promote ideas/projects to active work

* **Historical Review Frequency:** Track engagement with activity/objective history/logs

* **Qualitative:** User reports lower cognitive/organizational burden; "Did you feel able to re-enter activities without guilt?" (in-app prompt)

### **Technical**

* **API Usage Patterns:** Frequency, typical agent-driven vs user-initiated actions, latency/success rate

* **Multi-device Readiness:** Backend/IDs designed for sync, even if not enabled in MVP

---

## Technical Considerations

* **Backend Platform:** Firebase (fast setup, web/mobile SDKs, built-in auth), Supabase (open source, SQL, real-time), or custom Node/Postgres for full control. Tradeoffs: Firebase fastest for solo, Postgres for future complex queries.

* **API Design Principles:**

  * OpenAPI documentation for AI compatibility

  * Consistent resource naming, clear state management, and batch/atomic updates

  * Endpoints covering all CRUD for activities, objectives, touchpoints, state transitions, and calendar pulls

* **Data Model:**

  * **Activity:** id, name, category, state (Idea/Active/Completed/Archived), last_touched, gentle_interval, mva\[\], objective\[\], touchpoints\[\]

  * **Objective:** id, activity_id, label, status (open/completed/archived), created/completed_timestamps

  * **Touchpoint:** id, activity_id, timestamp, note (optional), source (manual/MVA/agent)

* **Authentication & Security:** OAuth2/token for API and calendar, app-level session tokens for AI/agent interfaces

---

## Phased Build Approach

> **Adjusted Timeline with AI Assistance: MVP in 2-3 weeks**

**Phase 1:**  

Activity/Objective/Touchpoint Data Model + Backend/API (local-only for dev, full backend from start)

* Design and implement API endpoints

* Build initial activity/objective/touchpoint logic

* API documentation (OpenAPI)

**Phase 2:**  

Continuity Overview + Shelf/Ideas Navigation

* Main overview, focused on Active activities

* Shelf/Ideas view, touchpoint/notes for shelved activities

**Phase 3:**  

Activity Detail Screen + Objective Management

* Per-activity logs, objectives, history UI

* Note-taking with touchpoints

**Phase 4:**  

MVA Interaction Improvements

* Dismissable, context-aware MVAs per gently inactive activity

* Quick mark-as-touched, undo, optional notes

**Phase 5:** *(Google Calendar integration deferred to ROADMAP — not in current product plan.)*

**Phase 6:**  

Language Polish and Calm UX

* Copy refinement, error/empty state handling, onboarding

*API-first codebase from day one; AI/Agent API and documentation ready for rapid prototyping and later device sync.*

---

## Narrative

On Monday, I tap open the Personal Continuity app—not to be reminded of all I "should" do, but to see: Where am I? My upcoming week unfolds, not as a grind but as an environment. My creative project is gently waiting, "quiet lately" not "overdue." I check a simple MVA—or dismiss it for now. Shelf projects and ideas are right there, ready for a note or an inspiration. At day's end, I review objectives checked off ("finished the book," "deployed that feature") and see exactly when and what I touched, with notes to my future self. There's no streak to break or shame to dodge—only continuity restored, again and again. The system adapts with me, and soon, even AI can help me keep my life in sync, gently.

---

**This blueprint preserves the anti-guilt philosophy and adds a robust, flexible structure for evolving personal continuity—combining MVAs, objectives, touchpoint logs, lifecycle states, and an API-ready for human or AI interaction.**

---

## Phase 7 Addendum: Make It Real

> Added: 2026-02-11

Phase 7 closes the critical CRUD gap and introduces the first reflection features. After this phase, the app is self-sufficient — a user can create, manage, and reflect on their continuity without touching the API directly.

### Create Activity

#### Problem
Users cannot create activities from the app. The API supports it, but there is no UI. This is the single biggest barrier to the app being usable as a daily product.

#### Solution
A floating action button (FAB) visible on both the Overview and Shelf tabs. Tapping it presents a gentle two-choice fork:
- "Something I'm doing" → creates as `active`
- "An idea for later" → creates as `idea`

The creation form is a single text field ("What is it?") with one confirm button. Category, gentle interval, and other details are deferred to the Edit flow — never required at creation time.

#### User Stories
- As a user, I want to start tracking a new activity in under 3 seconds so that capturing an idea has zero friction.
- As a user, I want to choose whether something is active or just an idea so that my overview stays focused.

#### UX Requirements
- FAB is visible on both tab screens, positioned bottom-right
- Two-choice fork uses calm, invitational language (not "Select a type")
- Name field is auto-focused with keyboard immediately visible
- Creation is optimistic — the activity appears on the relevant tab instantly
- After creation, navigate to the new activity's detail screen (invitation to add more, never required)
- If creation fails, show inline error with retry

#### Non-Requirements
- No category picker at creation time
- No gentle interval configuration at creation time
- No multi-step wizard or onboarding flow (Phase 7 scope)

---

### Edit Activity

#### Problem
Users cannot change an activity's name, category, or gentle interval after creation.

#### Solution
An edit surface on the Activity Detail screen, accessible via a "⋯" menu or edit icon in the header. Supports editing:
- Name (inline or modal edit)
- Category (free text, optionally suggesting existing categories)
- Gentle interval (human-readable presets: "Every few days" / "Weekly" / "Monthly" / "No nudges")

#### User Stories
- As a user, I want to rename an activity so that it reflects how I think about it now.
- As a user, I want to set how often I'd like to reconnect so that the app's nudges match my rhythm.

#### UX Requirements
- Gentle interval is displayed in human language, never raw day counts
- Interval presets map to: ~3 days / ~7 days / ~14 days / ~30 days / null
- Changes save optimistically with rollback on failure
- Edit surface is accessible but not the hero of the detail screen

#### Non-Requirements
- No bulk editing across multiple activities
- No activity type/template system

---

### Activity State Transitions from Detail

#### Problem
Users can see an activity's state on the detail screen but cannot change it. State transitions are only partially available (Shelf → Active on shelf cards).

#### Solution
A contextual actions section on the detail screen showing only valid transitions for the current state. Each transition uses calm, philosophy-aligned copy:

| Current State | Available Transitions | Copy |
|---------------|----------------------|------|
| Active | → Completed | "Mark as complete" |
| Active | → Idea/Shelf | "Move to shelf — it'll be here when you're ready" |
| Active | → Archived | "Archive — you can always bring it back" |
| Idea | → Active | "Start working on this" |
| Idea | → Archived | "Archive" |
| Completed | → Active | "Pick this back up" |
| Completed | → Archived | "Archive" |
| Archived | → Active | "Bring this back" |
| Archived | → Idea | "Move to ideas" |

#### User Stories
- As a user, I want to mark an activity complete from its detail screen so I can acknowledge finishing something.
- As a user, I want to shelve an active activity without guilt so I can take a break from it.

#### UX Requirements
- Only valid transitions for the current state are shown
- Transitions are optimistic with rollback on failure
- Completion moment is calm — simple acknowledgment, no fanfare or confetti
- Transition section is visible but secondary to the activity content

#### Non-Requirements
- No batch state transitions across multiple activities
- No transition history or undo (state can always be changed again)

---

### Delete Activity

#### Problem
Users cannot remove activities they no longer want. The API supports deletion but there is no UI.

#### Solution
A delete option in the edit/settings area of the detail screen (not alongside state transitions). Requires explicit confirmation with honest, non-scary language: "Remove this activity? Your touchpoint history will be gone."

#### User Stories
- As a user, I want to permanently remove an activity I no longer care about so my space stays relevant.

#### UX Requirements
- Delete is the hardest action to reach — buried in edit/settings, not alongside transitions
- Confirmation dialog uses honest language about what will be lost
- After deletion, user navigates back to the appropriate tab
- Delete is a hard delete (no trash/soft-delete concept)

#### Non-Requirements
- No undo after confirmation
- No soft-delete or trash bin

---

### "This Week" Reflection Card

#### Problem
Users have no sense of their weekly rhythm. The app shows activity-level status but not a holistic view of "what did I connect with this week?"

#### Solution
A passive "This Week" card at the top of the Overview screen showing which activities were touched in the last 7 days. No metrics, no counts — just names and presence.

- Active week: "This week you reconnected with Guitar, Writing, and Spanish."
- Quiet week: "A quiet week. That's okay too."

#### User Stories
- As a user, I want to see at a glance what I connected with this week so I feel a sense of gentle continuity.

#### UX Requirements
- Card derives from existing touchpoint data (no new API needed)
- Shows activity names only, no touch counts or time metrics
- Quiet week message is warm and non-judgmental
- Card is always visible at the top of Overview (not dismissable — it's context, not a prompt)

#### Non-Requirements
- No weekly metrics, charts, or comparisons to previous weeks
- No notification about the weekly summary

---

### "What's Next?" Gentle Intentions

#### Problem
After seeing what they connected with this week, users have no gentle nudge toward what might want attention next.

#### Solution
A section below the "This Week" card that shows active activities *not* touched this week as soft suggestions. Framed as an invitation, not a to-do list.

- "Anything you'd like to reconnect with?" followed by tappable activity chips/cards
- Tapping navigates to the activity detail — it doesn't create a commitment
- If all activities were touched this week, this section is hidden (celebration by absence)

#### User Stories
- As a user, I want gentle suggestions about what I might reconnect with so I can decide without pressure.

#### UX Requirements
- Only shows active activities not touched in the last 7 days
- Tapping a suggestion navigates to detail (no Quick Touch from here — that's the MVA card's job)
- Section hidden when all active activities have been touched
- Language is invitational: "reconnect with" not "you haven't done"

#### Non-Requirements
- No setting intentions or commitments
- No carry-over or tracking of whether suggestions were acted on

---

### Empty State Refresh

#### Problem
Current empty states reference navigation that doesn't exist yet ("Add an activity from the Shelf tab"). With the new FAB, empty states should guide users toward it.

#### Solution
Update all empty states to reference the "+" button and use language consistent with the new creation flow.

#### UX Requirements
- Overview empty: "Welcome to your continuity space — tap + to start something new"
- Shelf empty: "No ideas yet — tap + to capture one whenever inspiration strikes"
- Consistent with calm philosophy — no pressure, no rush

---

## Phase 8 Addendum: Life Balance + Visual Identity

> Added: 2026-02-11

Phase 8 transforms the app from an activity list into a life balance view. The same data, same philosophy, same backend — but organized around the question users are actually asking: "Am I staying connected to the parts of my life that matter?"

This phase addresses real usage feedback:
- Activities need grouping by life area to manage scale (11+ activities)
- The detail screen lacks visual hierarchy — everything reads at the same altitude
- Lifecycle actions (complete, shelf, archive) are too prominent for infrequent operations
- Objectives feel like a todo list — need softer language and presentation
- The overall design feels clinical — needs more warmth and personality

### Design Language Refresh

#### Problem
The app's visual design is functional but emotionally flat. Uniform card treatments, minimal typographic variation, and a neutral color palette create a "markdown document" feel rather than a warm, personal tool.

#### Solution
Establish a richer design language that supports visual hierarchy, life area identity, and emotional warmth:

- **Typography scale:** Introduce distinct sizes for hero headings, section headers, body, and metadata. Vary weights to create rhythm.
- **Life area color palette:** 6-8 muted, warm accent colors assigned to life areas. Used on area headers, activity badges, and subtle card accents. Not loud — think watercolor, not neon.
- **Spacing system:** Increase padding between major sections. Distinct spacing for hero zones vs. content zones vs. admin zones.
- **Card variation:** Not everything is a uniform card. Hero areas have no border. Touchpoint entries are lighter. Sections have varying visual weight.

#### UX Requirements
- Colors are harmonious and accessible (sufficient contrast ratios)
- Typography hierarchy is immediately scannable — you can tell sections apart at a glance
- Design stays calm — richer visuals should add warmth, not noise
- Consistent across all screens (overview, shelf, detail, all-activities)

#### Non-Requirements
- No dark mode in this phase (tokens can be prepared but not wired)
- No illustrations or custom artwork
- No animation system

---

### Life Area Grouping System

#### Problem
With 11+ activities, a flat list becomes overwhelming. Users think about their lives in areas — Music, Projects, Self Care, Relationships, Work — not as individual disconnected items. The app has a `category` field but treats it as metadata, not as an organizational concept.

#### Solution
Elevate the existing `category` field into a first-class "Life Area" concept in the UI:

- Activities are grouped under their life area (category) across all list views
- Each life area gets a consistent color accent from the palette
- Area headers show the area name with subtle presence indication (recently active vs. quiet)
- Activities without a category appear in an "Other" section — welcoming, not penalizing
- Areas are collapsible for managing visual density

**Color mapping:** Client-side only. A deterministic mapping from life area name → color from the palette (hash-based or first-assigned). No backend changes needed.

#### User Stories
- As a user, I want my activities grouped by life area so I can see how I'm balancing my life at a glance.
- As a user, I want each life area to have a distinct visual identity so I can orient quickly.

#### UX Requirements
- Grouping derives from the existing `category` field — no new data entry required
- Color assignment is automatic and consistent (same area always gets same color)
- Uncategorized activities are handled gracefully (not hidden, not punished)
- Areas are collapsible to manage screen density
- Life area colors appear consistently: overview headers, detail badges, activity cards

#### Non-Requirements
- No Life Area as a backend entity (validate concept with existing strings first)
- No life area management screen (create/rename/delete areas)
- No life area ordering or priority

---

### Overview Redesign: Life-Area-Grouped Layout

#### Problem
The overview shows a flat list of activities sorted by recency. As activity count grows, this becomes a wall of cards with no structure. Users lose the forest for the trees.

#### Solution
Restructure the overview to group activities under life area headers:

- Each life area section has a colored header with the area name
- Activities within each area show the existing card format (name, last touched, category badge)
- "Recently Active" and "Ready to Reconnect" sections are now organized within each life area
- Collapse/expand per area

#### UX Requirements
- Visual grouping creates scannable structure even with 10+ activities
- Life area headers use the area's accent color
- Quiet areas have a softer visual treatment than active ones
- Expand/collapse state persists for the session

#### Non-Requirements
- No area-level actions (can't archive/complete an entire area)
- No area reordering

---

### "This Week" + "What's Next?" Life Area Evolution

#### Problem
The "This Week" card currently names individual activities. At scale (11+ activities), listing them all becomes noisy. The user's real question is about life areas, not individual items.

#### Solution

**"This Week" evolves to life-area-level language:**
- "This week you connected with **Music** and **Projects**."
- Quiet areas mentioned gently: "**Self Care** has been quiet — ready when you are."
- If nothing touched: "A quiet week. That's okay too." (unchanged)

**"What's Next?" evolves to life-area-framed suggestions:**
- Groups quiet activities by life area: "**Music** has been quiet. Guitar? Singing?"
- Tapping an activity still navigates to its detail screen
- Hidden when all areas have been touched this week

#### User Stories
- As a user, I want to see which areas of my life I connected with this week, not just a list of individual activities.
- As a user, I want gentle suggestions framed by life area so I can decide which part of my life to reconnect with.

#### UX Requirements
- Language speaks in life areas, not activity names (unless an area has only one activity, then use the activity name)
- Still passes the calm test — no guilt, no metrics, no comparisons
- "What's Next?" grouping by area reduces visual noise compared to listing individual activities

---

### Activity Detail Screen Redesign

#### Problem
The detail screen presents all sections at equal visual weight — header, settings, objectives, touchpoints, and lifecycle actions all read at the same altitude. The result feels like a document, not an app. Lifecycle actions (complete, archive, shelve) are prominent despite being rare operations.

#### Solution
Restructure the detail screen into four distinct altitude layers:

| Layer | Content | Visual Treatment |
|-------|---------|-----------------|
| **Hero** (top) | Activity name, life area color accent, state badge, last touched | Large typography, generous spacing, emotional anchor |
| **Primary** (middle) | Quick Touch + Note — the daily interaction | Most prominent interactive element, visually distinct |
| **Depth** (lower) | Focuses (renamed from Objectives), Touchpoint timeline | Explorable sections, softer cards, collapsible |
| **Admin** (buried) | State transitions, settings, delete | Behind "⋯" menu or collapsed panel |

#### User Stories
- As a user, I want the detail screen to feel like opening a journal page for that activity, not reading a report.
- As a user, I want the most common action (logging a touch) to be the most visible element.

#### UX Requirements
- Clear visual distinction between layers (typography, spacing, card treatment)
- Quick Touch is the primary interactive element — not buried under other content
- Admin actions require intentional access (not accidentally tappable)
- Hero zone creates emotional connection with the activity
- Life area color accent appears in the hero zone (badge, subtle background tint, or border)

---

### Rename Objectives → Focuses + Visual Softening

#### Problem
"Objectives" with checkboxes feels like a todo list. The visual treatment (checkbox list, "Add" button) is indistinguishable from a task manager. This conflicts with the app's continuity philosophy.

#### Solution
- Rename "Objectives" to **"Focuses"** throughout the app — softer language that implies direction rather than tasks
- Redesign visual treatment: lighter cards/chips instead of checkbox-list format
- Still completable and archivable, but the presentation says "things I'm working on" rather than "tasks to finish"
- Section header: "Current Focuses" (not "Focuses (3)")
- Empty state: "No focuses yet — add one when you have a direction in mind"

#### User Stories
- As a user, I want my activity's sub-goals to feel like directions I'm exploring, not tasks I owe.

#### UX Requirements
- "Objectives" renamed to "Focuses" in all UI copy and component names
- Visual treatment is softer than current checkbox-list (cards, chips, or similar)
- Completion is still possible but presented as acknowledgment, not task-checking
- Count is not shown in the section header (avoid "3 remaining" energy)

#### Non-Requirements
- No change to the data model (the field is still `objectives` in the API)
- No change to API endpoints or contracts (purely a UI/copy change)

---

### Move Lifecycle Actions to Menu

#### Problem
"Mark as complete," "Move to shelf," and "Archive" are displayed as prominent action buttons on the detail screen. These are infrequent lifecycle operations that dominate the UI. For ongoing hobbies (Guitar, Singing), "Mark as complete" is semantically meaningless.

#### Solution
Move all lifecycle actions (state transitions) into the "⋯" menu or the Settings panel:
- Remove the standalone "Actions" section from the detail screen
- State transitions are accessible via the existing "⋯" menu
- Transitions still show only valid options for the current state
- Same calm copy as Phase 7 (preserved)

#### User Stories
- As a user, I don't want to see "Mark as complete" every time I open an ongoing hobby.
- As a user, I want lifecycle changes to be available but not in my face.

#### UX Requirements
- Lifecycle actions are accessible but require intentional navigation (menu tap)
- "⋯" menu now contains: edit/settings options + state transitions
- The detail screen's visible surface area is dedicated to daily interactions (touch, note, focuses)
- Same calm transition copy from Phase 7 is preserved

---

### "All Activities" Screen

#### Problem
Users have no way to see everything at once. The two-tab model (Active vs. Ideas) hides completed and archived activities entirely. With growing activity counts, users need a "where is everything?" view.

#### Solution
A new screen accessible from the Overview (link/button, not a third tab) showing all activities grouped by life area with state filtering:
- Default: show all states
- Filter chips: Active, Ideas, Completed, Archived
- Grouped by life area with colored headers
- Each card shows: name, state badge, last touched, life area color

This is the original PRD's "All Activities (archive/review, sort, filter)" navigation button, now realized with life area grouping.

#### User Stories
- As a user, I want to see all my activities across all states so I can get the full picture of my life.
- As a user, I want to filter by state so I can review completed or archived activities.

#### UX Requirements
- Accessible from Overview via a clear link/button (not a third tab)
- Grouped by life area with the same color treatment as overview
- State filter chips for quick filtering
- Tapping an activity navigates to its detail screen
- Shows completed and archived activities (not visible anywhere else)

#### Non-Requirements
- No search (future phase)
- No sort options beyond the default (grouped by area, sorted by recency within area)
- No bulk actions

---

### Life Area Picker in Create Flow

#### Problem
Activities created via the FAB have no life area assignment. Users must go to the detail screen's settings to add a category. This means new activities often land in "Other" on the overview.

#### Solution
Add an optional life area selection step to the creation flow, after the name input:
- Show existing life areas as tappable colored chips
- Include a "+ New area" chip for free text entry
- Selection is optional — "Skip" is always available
- If selected, the category is set on creation

#### User Stories
- As a user, I want to assign a life area when creating an activity so it appears in the right group immediately.

#### UX Requirements
- Life area picker appears after name entry (not before — name is still the primary input)
- Existing areas shown as chips with their assigned colors
- Skippable — "Skip" button or just tapping "Create" without selecting
- New area creation is inline (free text chip)
- Does not slow down the 3-second creation target for users who skip

#### Non-Requirements
- No area management (rename, delete, merge) in the create flow
- No area descriptions or configuration

---

## Phase 9 Addendum: Polish & Fixes

> Added: 2026-02-11

A focused batch of UX fixes, interaction improvements, and one vertical-slice feature (touchpoint editing) based on real usage feedback after Phases 7–8. No new screens, no new data concepts — just making what exists work better.

### Touchpoint Editing

#### Problem
Touchpoints are currently immutable after creation. Users need to fix timestamps (logging retroactively) and add notes to quick touches. The append-only design (ADR-0009) prevents deletion but shouldn't prevent correction.

#### Solution
Allow editing `note` and `timestamp` on existing touchpoints. `source` and `activityId` remain immutable. Deletion remains blocked.

- **Mobile:** Long-press a touchpoint in the timeline → edit sheet slides up with date/time picker + note field
- **Web:** Hover reveals a subtle pencil/⋯ icon → same edit sheet
- Edits are invisible — no "(edited)" indicator. The corrected version is the truth.

#### Vertical Slice
- DB migration: remove any update restrictions on touchpoints table
- OpenAPI contract: add `PATCH /touchpoints/:id` with `{ timestamp?, note? }` body
- API route: PATCH handler, validate ownership, allow only `note` and `timestamp`
- Domain rule: document that `source` and `activityId` are immutable post-creation
- Mobile: `useUpdateTouchpoint` mutation hook + edit sheet component + long-press interaction

#### Non-Requirements
- No delete (still blocked — append-only for existence, not content)
- No editing `source` or `activityId`
- No edit history or "(edited)" visual indicator

---

### Auto-Continue on New Life Area

#### Problem
In the create flow, when a user types a new life area name, they must manually tap "Start tracking" to proceed. The act of typing and confirming a new area name is already a decision — the extra tap is friction.

#### Solution
After the user submits a new life area name (via keyboard return or confirm), auto-proceed to creation instead of requiring an additional button tap.

---

### Admin Menu to Header

#### Problem
The "⋯" admin menu (settings, state transitions, delete) is at the bottom of the Activity Detail screen. With a long touchpoint history, it requires scrolling past all content to access. This is especially poor on mobile.

#### Solution
Move the "⋯" trigger to the screen header (top-right). Tapping opens a bottom sheet containing the same admin content: settings (name, category, interval), state transitions, and delete.

#### UX Requirements
- "⋯" is always reachable regardless of scroll position
- Bottom sheet opens with the same sections currently in the inline admin panel
- No content changes — just relocation from bottom-of-page to header-triggered sheet
- Works well on both mobile (bottom sheet) and web (sheet or popover)

---

### Rename "Focuses" Back to "Objectives"

#### Problem
The Phase 8 rename from "Objectives" to "Focuses" was an overcorrection. The original complaint was about the checkbox visual treatment (which was fixed with cards), not the word. "Focuses" is too generic and doesn't communicate accomplishable goals.

#### Solution
Rename "Focuses" back to "Objectives" in all UI copy. Keep the Phase 8 card-based visual treatment (no checkboxes). Component filenames can stay as-is or be updated — engineering discretion.

---

### Life Area Sections Default Collapsed

#### Problem
The Overview currently shows all life area sections expanded by default. With 5+ areas, the screen is a wall of cards on load — defeating the purpose of grouping.

#### Solution
Default all life area sections to collapsed. Users can expand any area with a tap. Expand/collapse state still persists for the session.

---

### Collapsed Header Layout Enrichment

#### Problem
When collapsed, life area headers show the area name, count badge, and last-touched time. The quiet activity count is missing, reducing at-a-glance value.

#### Solution
Two-line collapsed header layout:
- **Line 1:** Area name + last touched recency (e.g., "Music · Today")  — right side: count + chevron
- **Line 2:** Activity count + quiet count (e.g., "3 activities · 1 quiet")

#### UX Requirements
- Both lines visible in collapsed state
- "Quiet" count only shown when > 0
- Recency uses the existing friendly format ("Today", "Yesterday", "3 days ago")
- Compact enough that 5+ collapsed sections are scannable without scrolling

---

### Fix Quiet Activity Logic

#### Problem
Activities with no touchpoint history (`lastTouchedAt: null`) are immediately shown as "quiet" on the Overview, even if they were just created. A brand new activity shouldn't be considered quiet — it hasn't had a chance to be touched yet. Additionally, the gentle interval (nudge frequency) may not be factored into the quiet determination.

#### Solution
When determining if an activity is quiet, use `(lastTouchedAt ?? createdAt)` as the baseline. Compare against `gentleIntervalDays` (defaulting to 7 if not set). An activity is only "quiet" if more time has passed than its gentle interval since the last touch or creation.

#### Affected Areas
- `activity-helpers.ts` or wherever `isGentlyInactive` is computed
- `LifeAreaSection` quiet activity counting
- `WhatsNextSection` and `ThisWeekCard` quiet area logic
- Any MVA prompt logic that triggers on "quiet" activities

---

## Phase 14 Addendum: Settings + Fitbit Integration + In-App Feedback

> Added: 2026-02-12

Phase 14 adds the first Settings screen, the first third-party fitness integration, and a lightweight beta feedback channel. After this phase, workouts auto-flow into the app without manual logging, and beta testers have a frictionless way to share bugs and UX impressions.

---

### Settings Screen

#### Problem
The app has no settings or preferences screen. Sign-out lives in a temporary location. As integrations grow, there's no home for configuration. (Google Calendar is not in the current product plan; see ROADMAP.)

#### Solution
A Settings screen accessible via a gear icon in the Overview header (top-right area, near or replacing any existing header controls). It is a stack screen, not a tab — settings are infrequent and shouldn't compete with Overview and Shelf for tab real estate.

**Sections:**
- **Integrations** — Fitbit (new). Calendar not in current plan (see ROADMAP).
- **Account** — Sign out button, app version display
- **About** — App version, build number

#### User Stories
- As a user, I want a single place to manage my connected accounts and app settings so I'm not hunting through different screens.

#### UX Requirements
- Gear icon in Overview header provides clear, discoverable access
- Settings screen follows the app's calm visual language (generous spacing, muted typography hierarchy)
- Each integration shows connection status at a glance (connected/not connected)
- Sign-out is accessible but not the hero of the screen
- Empty/default state is welcoming: "No integrations connected yet — connect services to enrich your continuity automatically"

#### Non-Requirements
- Google Calendar is not in the current product plan (deferred to ROADMAP).
- No dark mode toggle (tokens exist, wiring deferred)
- No notification preferences (notifications not implemented)
- No data export (deferred)

---

### Fitbit Integration: Auto-Import Workouts as Touchpoints

#### Problem
Users who exercise regularly must manually log touchpoints for physical activities. This is friction that discourages consistent tracking. Fitbit already records workouts with timestamps, duration, and type — data that maps directly to touchpoints. The app should recognize effort that's already been tracked elsewhere.

#### Solution
Connect a Fitbit account and map it to a single activity. All Fitbit workouts are automatically imported as touchpoints on that activity. Import happens via polling on app open plus a manual "Sync now" button.

**How it works:**

1. **Connect:** In Settings → Integrations → Fitbit, tap "Connect Fitbit." Opens browser-based Fitbit OAuth2 flow. On success, tokens are stored server-side.
2. **Configure:** After connecting, user picks which activity receives imported workouts via an activity picker. This mapping is stored server-side.
3. **Auto-import:** When the app opens (or becomes active from background), the mobile client triggers a sync. The API polls Fitbit for recent workouts (last 7 days), deduplicates against already-imported touchpoints, and creates new touchpoints for any new workouts.
4. **Manual sync:** A "Sync now" button in Settings → Fitbit and on the connected activity's detail screen allows on-demand sync.
5. **Activity indicator:** The connected activity's detail screen shows a small "Connected to Fitbit" badge and a sync button. Fitbit-sourced touchpoints display with a "fitbit" source badge in the timeline (consistent with existing "manual"/"mva"/"agent" badges).
6. **Disconnect:** In Settings, "Disconnect Fitbit" removes tokens, clears the activity mapping, and stops all future imports. Existing touchpoints remain (they're real history).

**Touchpoint creation per workout:**
- `timestamp`: Workout start time from Fitbit
- `note`: Auto-generated — "{duration} {workout type}" (e.g., "35 min Run", "1h Bike Ride", "20 min Yoga")
- `source`: `"fitbit"` (new source type)
- `externalId`: Fitbit workout log ID (for deduplication)

**Import scope:** All Fitbit workout types. No filtering by type — the user chose which activity to map, so everything goes there.

#### User Stories
- As a user, I want my Fitbit workouts to automatically appear as touchpoints so I don't have to manually log exercise.
- As a user, I want to see on my activity that it's connected to Fitbit so I know imports are flowing.
- As a user, I want to trigger a manual sync when I know I just finished a workout and want to see it immediately.
- As a user, I want to disconnect Fitbit cleanly without losing my existing touchpoint history.

#### UX Requirements
- Fitbit OAuth flow opens in system browser (consistent with Google Sign-In pattern)
- Activity picker shows only `active` activities (not ideas, completed, or archived)
- Connected activity's detail screen shows a subtle "Fitbit connected" indicator — not a hero element, but visible
- Sync button shows brief loading state, then "Synced" with relative timestamp ("Last synced: just now")
- Fitbit-sourced touchpoints in the timeline show a "fitbit" source badge (small, consistent with existing badges)
- Auto-generated notes are human-readable: duration in friendly format + workout type name
- If Fitbit API is unreachable during sync, fail silently with no error banner (calm — it'll sync next time). Manual sync shows a gentle inline error: "Couldn't reach Fitbit — try again in a moment"
- Disconnect confirmation is honest: "Disconnect Fitbit? Future workouts won't be imported. Your existing touchpoints will stay."

#### Calm Test
- **Passes.** Auto-import recognizes effort without demanding logging. The app never says "you haven't worked out" — it only shows presence when you do. If Fitbit is disconnected, no nagging to reconnect. Sync failures are silent on auto, gentle on manual.

#### Non-Requirements
- No filtering by workout type (all workouts imported)
- No multiple activity mappings (one Fitbit account → one activity). See open questions.
- No Fitbit webhook/subscription API (polling only in this phase)
- No historical backfill beyond 7 days on initial connect (keeps first sync fast; user can manually log older history if they want)
- No Fitbit data displayed beyond what becomes a touchpoint (no heart rate, calories, etc.)

#### Technical Notes (added by tech lead review)
- **Redirect URI**: Fitbit OAuth uses the same redirect pattern as Google Calendar — the mobile deep link (`tend://fitbit-callback`) captures the OAuth redirect, and the mobile app sends the authorization code to the API's `POST /fitbit/callback`. This is documented in ADR-0016.
- **Dedup edge case**: If the user changes their target activity (e.g., from "Exercise" to "Fitness"), previously imported workouts stay on the old activity. Workouts in the sync window may be re-imported to the new activity. This is acceptable for MVP — touchpoints are history, and activity switching is infrequent.
- **Token storage**: Fitbit tokens are stored with the same security posture as Google Calendar tokens (plaintext in DB, RLS-enabled, service-role access). Documented as known tech debt in ADR-0016.

#### Open Questions
- **Multi-activity mapping (research).** Could workouts be routed to different activities based on workout type? (e.g., "Running" → Exercise, "Yoga" → Self Care.) This requires investigating the Fitbit API's workout type taxonomy and designing a mapping UI. Marked as a technical research item for a future phase — start with one-to-one mapping and validate the integration pattern first.

---

### In-App Feedback for Beta Testers

#### Problem
Friends are testing the app and have no way to report bugs or share UX impressions without leaving the app. By the time they switch to a messaging app, context is lost and the feedback never arrives. The app needs a zero-friction feedback channel.

#### Solution
A draggable floating feedback button visible on all screens. Tapping it opens a simple text input that writes to a `feedback` table. No categories, no ratings, no follow-up — just an open channel.

**The button:**
- Small circle with a speech bubble icon
- Default position: bottom-left (opposite the FAB on bottom-right)
- Draggable to any screen edge — snaps to nearest edge when released
- Semi-transparent when idle (~40% opacity), full opacity when touched or dragged
- Visible on all screens including activity detail, settings, etc.
- Does not interfere with existing FAB, bottom sheets, or tab bar

**The feedback sheet:**
- Opens as a bottom sheet when the floating button is tapped
- Multiline text input, placeholder: "What's on your mind?"
- Send button (disabled when input is empty)
- Auto-captures behind the scenes (not shown to user): current screen/route, app version, platform (android/ios/web), timestamp, user ID
- After send: brief "Thanks!" confirmation toast, sheet auto-dismisses, input clears
- If send fails: gentle inline error "Couldn't send — try again?" with retry

**Backend:**
- `feedback` table stores all submissions
- `POST /feedback` endpoint (authenticated, write-only)
- No read/list/delete endpoints in the app — feedback is queried directly via Supabase dashboard or SQL export for AI summarization

#### User Stories
- As a beta tester, I want to share feedback the instant I notice something so I don't lose the thought.
- As the developer, I want structured feedback with screen context so I can understand where issues occurred.

#### UX Requirements
- Floating button is always accessible but never blocks important UI (draggable solves this)
- Button position persists for the session (resets on app restart to default bottom-left)
- Feedback sheet is minimal — no categories, no screenshots, no ratings
- Auto-captured context is invisible to the user (no "we're collecting your screen info" disclosure needed for a personal beta)
- Works on all platforms (Android, Web, iOS)
- Feedback submission is fast — no loading screens, just send and done

#### Calm Test
- **Passes.** It's there when you need it, invisible when you don't. No prompting, no "how would you rate this experience?" popups, no periodic nudges to give feedback. Just an open door.

#### Non-Requirements
- No screenshot capture
- No feedback categories or types (free text only — AI summarization handles categorization)
- No in-app feedback viewing or management
- No response/reply mechanism
- No analytics or feedback metrics in the app
- No "you haven't given feedback in a while" prompts (obviously)

---

## Objectives UX Refinement

> Added: 2026-02-15

The current objectives UI uses three sections (open, acknowledged, archived) with per-objective Archive buttons and hint text ("Done — tap to reopen", "Archived — tap to reopen"). This feels cluttered and doesn't communicate accomplishment when checking something off. This refinement makes the completion moment satisfying, simplifies the structure, and reduces visual noise.

### Problem

- The open → acknowledged → archived relationship feels vague and doesn't convey accomplishment
- Per-objective Archive buttons and hint text clutter the UI
- Archived objectives take up space when they're rarely needed
- No way to edit or delete objectives (only status transitions)

### Solution

1. **Remove clutter:** No per-objective Archive button. No hint text ("Done — tap to reopen" or "Archived — tap to reopen") on any objective.

2. **Tap = complete:** When an open objective is tapped, it transitions to completed state with: green left accent, grey background, text crossed through. Tap again (on a completed objective) reopens it.

3. **Single list, sorted:** Open and completed objectives share one section. Open objectives first, completed at bottom. No separate "Acknowledged" section.

4. **Batch "Archive completed":** When there are completed objectives, show a subtle link/button below the list: "Archive completed". Tapping it moves all completed objectives to archived in one action.

5. **Archived behind a tap:** Archived objectives are not listed inline. Show a subtle, non-prominent row: "Archived (N)" that is tappable. Tapping opens a sheet (or modal) listing archived objectives. Each archived objective can be tapped to reopen (return to open). Long-press in archived view offers Edit and Delete (Archive is redundant there).

6. **Long-press menu:** On any objective in the main list (open or completed), long-press opens a menu: Edit | Archive | Delete. Edit opens an edit sheet like touchpoints (bottom sheet with text field for the label). Archive moves that specific objective to archived. Delete removes it with confirmation.

### Language

Use **"completed"** throughout, not "acknowledged". "Acknowledged" is too vague and doesn't communicate accomplishment.

### User Stories

- As a user, I want tapping an objective to feel like accomplishing it (clear visual change: strikethrough, green, grey) so completion is satisfying.
- As a user, I want to archive completed objectives in one action when I'm ready to tidy up.
- As a user, I want archived objectives out of the way but reachable when I need them.
- As a user, I want to edit, archive, or delete individual objectives via long-press when needed.

### UX Requirements

- Objectives show no Archive button, no hint text
- Tap open → completed (green accent, grey background, strikethrough on label)
- Tap completed → reopen
- Single list: open first, completed at bottom
- "Archive completed" control appears below the list when there are completed objectives (subtle link or button)
- "Archived (N)" row is subtle, tappable; opens sheet with archived list
- Archived sheet: tap objective to reopen; long-press for Edit | Delete
- Long-press on main list objective: Edit | Archive | Delete
- Edit opens bottom sheet with label text field (same pattern as touchpoint edit)
- Web: hover-revealed edit/action affordance where long-press is used on mobile

### Calm Test

Passes. Tap-to-complete is acknowledgment, not pressure. Archive is optional and user-initiated. Long-press is discoverable but not in your face.

### Non-Requirements

- No change to API or data model (objectives still have `open | completed | archived` status)
- No change to objective creation flow
- No bulk edit or reorder

### Acceptance Criteria (Implementation Prompt)

Implement the Objectives UX Refinement per this PRD addendum. All of the following must be true when done:

1. **FocusItem (objective card):** No Archive button visible. No hint text ("Done — tap to reopen" or "Archived — tap to reopen"). Tap toggles between open and completed. Completed state: green left accent, grey background, strikethrough on label text.

2. **FocusList layout:** Single section. Open objectives first, completed at bottom. No separate "Acknowledged" collapsible section. Remove all uses of "acknowledged" in copy; use "completed" instead.

3. **Archive completed batch:** When `objectives.completed.length > 0`, show "Archive completed" (or similar) as a subtle link/button below the objective list. Tapping it transitions all completed objectives to archived in one batch (or sequential API calls with optimistic update).

4. **Archived handling:** Archived objectives are not rendered inline in FocusList. Instead, show a subtle tappable row "Archived (N)" (e.g. grey, de-emphasized). Tapping opens a bottom sheet (or modal) that lists archived objectives. In that sheet: tap an objective to reopen it; long-press shows Edit | Delete (no Archive).

5. **Long-press menu:** On any objective in the main list (open or completed), long-press opens a contextual menu with: Edit, Archive, Delete. Edit opens a bottom sheet with a text field for the objective label (same UX pattern as EditTouchpointSheet). Archive transitions that objective to archived. Delete shows confirmation, then removes.

6. **Web parity:** Where long-press is used on mobile, provide hover-revealed affordance (e.g. pencil/⋯ icon) on web to trigger the same actions.

7. **API usage:** Use existing `PATCH /objectives/:id` for status and label updates. Use existing `DELETE /objectives/:id` for delete. No new endpoints.

8. **Optimistic updates:** All mutations (complete, reopen, archive, batch archive, edit, delete) use optimistic update with rollback on failure.

---

## Life Area Chart Filter (Overview Visualization)

> Added: 2026-02-18

The overview "Where you've been lately" life area visualization shows circle sizes by touchpoint weight. When one life area (e.g. work) has far more touchpoints than others, it dominates the chart and makes it hard to see relative balance among the rest. Users want a simple way to include/exclude life areas in the chart so they can compare the others without that dominance.

### Problem

- One high-touchpoint life area (e.g. work) skews the visualization so other areas look tiny.
- Users want to see relative weights "excluding work" (or other areas) without removing the filter UI from the main view or adding a permanent row of chips.

### Solution

A single, low-profile control on the life area visualization card that opens a **compact bottom sheet** (or popover on web). The sheet lists all life areas that appear in the chart with a **toggle per area** ("Show in chart" / include in chart). All areas are included by default. Excluded areas are omitted from the chart; weights and circle packing recompute so the remaining areas show relative balance. Filter state is **session-only** (resets on app restart). The control must not take much space when closed — e.g. a small filter icon or "Adjust chart" text link near the viz (top-right of the card or next to the subtitle).

### User Stories

- As a user, I want to exclude one or more life areas from the chart so I can see the relative weights of the rest.
- As a user, I want the filter to be one tap away (icon or link) and not always visible as a row of chips.
- As a user, I want to turn areas back on easily in the same sheet.

### UX Requirements

- One affordance on the visualization card: small filter icon (e.g. filter/slider) or "Adjust chart" text link. Placement: top-right of the card or next to the subtitle. No chips or toggles visible until the user opens the sheet.
- Tap opens a bottom sheet (mobile) or popover (web). Title e.g. "Show in chart" or "Life areas in chart".
- Sheet content: one row per life area (name + area color accent). Each row has a toggle or checkbox: on = included in chart, off = excluded. All on by default.
- Closing the sheet (swipe down / tap outside) applies the current selection. Chart updates immediately when toggles change (no "Apply" button required).
- If the user excludes all areas, show the same empty state as when there are no areas (e.g. "Touch activities to see them here") and do not persist "all excluded" as a special state — treat as empty chart.
- Subtitle when any area is excluded: optional short hint e.g. "Excluding Work" or leave as "Your continuity at a glance".
- Life area sections and activity list below the viz are **unchanged** — filtering affects only the visualization.
- Filter state is session-only (not persisted). Resets when the app is restarted.

### Calm Test

Passes. The control is optional and unobtrusive. No guilt, no prompts. User chooses when to adjust the chart.

### Non-Requirements

- No persistence of filter state across sessions.
- No change to API or data model (filtering is client-side from existing life area data).
- No filter chips or always-visible toggles on the overview.

### Open Questions

- None. Implementation can use a small filter icon; if the team prefers "Adjust chart" text link for discoverability, that is acceptable.

---

## Log Touch with Date/Time (Thread Detail + Shelf)

> Added: 2026-03-01

Users often log touches later than when the activity actually happened. Today they must log (with "now") then long-press the new touchpoint to edit the date. That's two steps and feels like fixing a mistake. The primary zone on Thread Detail also keeps a large form always visible, which can feel heavy.

### Problem

- Users cannot set the date/time when logging a touch; they have to log and then edit the touchpoint.
- The always-visible "What did you do? (optional)" form plus Quick touch / Log takes up space and can feel like an empty box waiting to be filled.

### Solution

- **Thread Detail primary zone:** Remove the inline AddTouchpointForm. Replace with:
  - **Quick touch** — primary control (one tap logs with "now", no note). Same behavior as today's quick touch.
  - **Log** — opens a bottom sheet with the same fields as Edit Touchpoint: date, time, and note. Default date/time = now; focus on the note input. Note is optional. Saving creates a touchpoint with the chosen timestamp and note so users can backdate in one step.
- **Shelf:** "Log Touch" opens the same Log touch sheet (instead of immediately creating a touchpoint), so the experience is consistent and Shelf users can also set date/time and note when they want.

### User Stories

- As a user, I want to set when a touch happened when I log it, so I don't have to log and then edit.
- As a user, I want a one-tap way to log "I did this just now" without opening a form.
- As a user, I want the option to add a note and/or change the date when I log from Thread Detail or from the Shelf.

### UX Requirements

- **Thread Detail:** Quick touch is the most prominent control (primary button); Log is secondary (e.g. text or outline). Tapping Log opens a bottom sheet titled e.g. "Log a touch" or "When did you do this?" with date, time, and note fields. Date and time default to now; keyboard focus (or initial focus on mobile) on the note field. Empty note is allowed. Save creates the touchpoint with the chosen timestamp and note; Cancel dismisses without creating.
- **Sheet behavior:** Same layout and interaction as EditTouchpointSheet (date row, time row, note field, Save/Cancel). No "Remove from timeline" in create mode. Validation: only require valid date/time; note is optional.
- **Shelf:** "Log Touch" on a thread card opens the same Log touch sheet (for that thread), not an immediate quick touch. Quick touch from Shelf can remain as a separate one-tap action if desired, or Shelf can have a single "Log touch" that always opens the sheet; product choice is "Log Touch opens sheet" for consistency.
- **Calm language:** No change to existing copy; avoid any wording that implies obligation.

### Non-Requirements

- No change to Edit Touchpoint flow (long-press on timeline entry still opens edit sheet).
- No persistence of "last used" date/time for the Log sheet; always default to now.
- No mandatory note when using the Log sheet.

### Open Questions

- None. API already accepts `timestamp` on POST /touchpoints; mobile will send the value from the sheet.

---

## Week/Month in Review (Review Tab)

> Added: 2026-03-01

Users want a place that answers "What did I do this week/month?" or "What have I done so far?" with more granularity than the Overview bubble viz (which shows relative weights) or the single-sentence "This Week" card. Goal: show where they showed up — a calm look-back that highlights presence, not productivity.

### Problem

- The Overview "This Week" card is one sentence at life-area level; it doesn't show which days or what happened when.
- The activity circle viz shows relative emphasis, not a time-bound record of presence.
- There is no dedicated screen for "what did I do this week/month" with a day-by-day or thread-by-thread view.

### Solution

- **Third tab: Review** (or "Look back"). Tab bar: Overview | Shelf | Review.
- **Range selector:** "This week" (last 7 days) / "This month" (last 30 days). "So far" is implicit (range is always up to today).
- **Day-by-day timeline:** Reverse-chronological list of days that have at least one touch. Each day shows:
  - Date (e.g. "Today", "Sunday, Mar 1", "Saturday, Feb 29").
  - Threads touched that day (name + life area). Tapping a thread opens thread detail.
  - Optional: expand/collapse that day to show touchpoint notes (the "what did I do" in the user's words).
- **Optional: Objectives completed this period.** A compact section listing objectives completed in the selected range (thread name + objective label). No big number; the list is the content.
- **Empty state:** "Nothing this week yet" / "A quiet week. That's okay too." (or equivalent for month). No guilt language.
- **Data:** Use existing GET /touchpoints with `since` (start of week or month) and no `threadId` to fetch all touchpoints in range. Group by calendar day (user local or UTC per product choice). Objectives completed in range may require client-side filter of objectives by `completedAt` or a future API filter; if API does not support it, derive from threads + objectives list or defer objectives block to a follow-up.

### User Stories

- As a user, I want to see what I did this week or month in one place so I can reflect on where I showed up without feeling judged.
- As a user, I want to see which days I touched which threads so the picture is more granular than the overview summary.
- As a user, I want to optionally expand a day to see my notes so I can recall what I actually did.
- As a user, I want to tap a thread from the review to open its detail.

### UX Requirements

- **Calm language only.** No counts as hero (e.g. avoid "12 touchpoints this week" as the main message). No comparisons to previous weeks/months. No streaks, goals, or shame words.
- **Range control:** Clear labels for "This week" and "This month"; selection persists for the session or is remembered (product choice).
- **Timeline:** Days with no touches are omitted. Most recent day at top. Date formatting consistent with rest of app (e.g. "Today", "Yesterday", then weekday + date).
- **Expand for notes:** If we show touchpoint notes, they appear in context under the day (e.g. under each thread for that day, or a single expandable section per day). Notes are optional — no empty "No notes" clutter.
- **Objectives block (if included):** Small section, e.g. "Objectives completed this week" with list of thread name + objective label. No completion count as headline.
- **Empty state:** Welcoming and neutral. "Nothing this week yet" / "A quiet week. That's okay too." — never "You haven't done anything."

### Non-Requirements

- No weekly/monthly metrics or charts (e.g. bar chart of touches per day).
- No comparison to previous periods.
- No notification or prompt to "fill in" the review.
- No mandatory reflection or journal entry for the period.

### Open Questions

- **Objectives in range:** If GET /objectives does not support filtering by `completedAt` in a range, either (1) fetch all objectives and filter client-side for the period, or (2) ship the tab without the objectives block and add it in a follow-up when API or client logic is ready.

---

## First-Run Tour: See Your Space + One Touch

> Added: 2026-03-01

After the onboarding wizard (life areas + threads), users land on Overview with content but no habit yet. This addendum defines a short, optional post-wizard flow that orients them and introduces the core action — adding a touch — without a mandatory tutorial.

### Problem

- The wizard creates life areas and threads, then drops the user on Overview. They may not know that "touching" a thread is the primary way to reconnect.
- Thread Detail (Quick touch, Log) is the main interaction surface; new users have never seen it in context.
- A full product tour would conflict with the app's calm, low-pressure philosophy. We need a single, skippable moment that teaches the one thing that matters: tap a thread, add a touch.

### Solution

- **Overview (first time after wizard):** Show a one-time nudge — a compact card or banner — that says, in effect: "Your threads are here. Tap one to add your first touch; that's how you pick up where you left off." Include a clear way to dismiss ("I'll explore" or X). No forced navigation.
- **Thread Detail (first time only):** When a user opens Thread Detail and has not yet added a touch (or dismissed the hint), show a short hint near Quick touch / Log: "Quick touch = right now. Log = add a note. Either one counts." Dismissible; never shown again after first touch or dismiss.
- **Persistence:** Use a "first-run tour" flag (e.g. stored alongside onboarding completion) so the Overview nudge and Thread Detail hint each show at most once per user/device. No progress bars, no "Complete to continue."

### User Stories

- As a new user, I want to see where my threads live and be gently invited to add one touch so I understand the main way to reconnect.
- As a new user, I want to skip the nudge and explore on my own without being prompted again.
- As a new user, when I open a thread for the first time, I want a brief explanation of Quick touch vs Log so I know what to tap.

### UX Requirements

- **Calm language only.** No "Complete this step," no progress indicators, no guilt if they skip.
- **Overview nudge:** Single, skippable card or banner. Copy must emphasize "tap a thread" and "add a touch" / "pick up where you left off." Dismissal must be one tap (no multi-step "Are you sure?").
- **Thread Detail hint:** One-time only. Visible only when the user has not yet added any touch (or has not dismissed the hint). Place near Quick touch / Log. Dismissible; also cleared when the user adds their first touch (any thread or this thread — product choice; recommend "this thread" or "any touch" for simplicity).
- **Persistence:** Both nudge and hint are one-time. Store "first-run tour seen" / "first touch added" (or equivalent) so we never show them again after dismiss or first touch.

### Non-Requirements

- No multi-step mandatory tutorial.
- No coach marks on every screen.
- No "Complete to continue" or blocking UI.
- No new routes; reuse Overview and Thread Detail.

### Open Questions

- **Scope of "first touch":** Does clearing the Thread Detail hint depend on "first touch on this thread" or "first touch anywhere"? Recommending "first touch anywhere" for simplicity so one touch anywhere dismisses the hint globally.
