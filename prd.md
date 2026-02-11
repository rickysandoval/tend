# V1 Application Blueprint: Personal Continuity + Re-Entry System

A calm, anti-guilt continuity hub for solo users, blending gentle activity tracking, objective achievement, and idea incubation—all with a modern API-first backend and built for AI and cross-device flexibility from the start.

---

## Goals

### Business Goals

* Validate a solo-user continuity system with an anti-guilt, gentle re-engagement philosophy

* Establish API-first technical foundation for both direct use and autonomous agent/AI integration

* Achieve >80% weekly active usage in the first 30 days, even as scope expands to backend/API and objectives

* Reliably connect to Google Calendar, providing a trustworthy, non-disruptive view of upcoming events

### User Goals

* Eliminate overload from juggling separate calendars, task managers, and notes by consolidating into one intuitive space

* Re-enter neglected or shelved activities without stress, pressure, or punitive design

* Effortlessly track “touchpoints” and reflect on activity logs, without having to remember everything

* Manage not just recurring activities (e.g., Exercise, Guitar) but also promote ideas/projects from shelf to active and celebrate completion

### Non-Goals

* Enforce rigid habits, productivity streaks, or gamification

* Build social, sharing, or leaderboard features

* Complex analytics or goal-planning wizards

---

## Key User Stories

**Primary Persona: Creative Knowledge Worker**

* As a user, I want a single system that gently reminds me what’s coming up, what I’ve recently touched, and what’s gone quiet, focused on *active* activities.

* As a user, I want to easily move ideas/projects from “shelf” to “active,” and mark them complete or archive when I’m done—with full activity logs.

* As a user, I want to have both quick MVAs (minimum viable actions) for continuity and deeper objectives (“quests”) to check off in each activity.

* As a user, I want to log touchpoints with notes, especially for ongoing projects, to see my progression over time.

* As a user, I want to access and update my activities via API/voice/AI agents eventually.

* As a user, I need all navigation, confirmation, and completion flows to feel calm, optional, and dismissable.

---

## Functional Requirements

### **Activity Lifecycle Management**

* **States:** All activities must support four main states:

  * **Idea/Shelf:** Not active but visible, can log new touchpoints/notes and promote to Active at any time

  * **Active:** Included in Continuity Overview and tracked for inactivity (“gently inactive” cues)

  * **Completed:** Marked finished and archived from Active

  * **Archived/Shelved:** Can store completed (or paused) activities for reflection or later reactivation

* **CRUD Operations:** Create, edit, delete, and state-transition for activities and all related data

### **Objective System**

* Define, edit, complete, and archive Objectives (“quests”) *distinct from MVAs* per activity

* View full list of objectives with completion state in Activity Detail screen

* Ability to review archived/completed objectives and optionally hide them

### **Touchpoints with Notes**

* Mark activity “touched” by:

  * Completing an MVA

  * Logging manual entry (with optional note, e.g., “resumed project, updated README”)

* Store timestamp and notes per touchpoint in activity log

### **Continuity Overview + Navigation**

* **Overview Screen:**

  * Filters to *Active* activities only for “Recently Active” and “Gently Inactive”

  * Upcoming 7-day Google Calendar (event titles/times, density indicator)

  * Dismissable MVA actions for each gently inactive activity (never forced, always optional)

* **Shelf/Idea View:**

  * View, edit, and touch “shelved” ideas/projects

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

* **Google Calendar Integration:** OAuth2 consent, read-only access, event metadata pulled/displayed

* **Gentle, Uniform UI:** Consistent navigation (Overview → Activity Detail ↔ Shelf), accessibility, and non-punitive language throughout

---

## User Experience Flows

### **Overview Screen**

1. **Upcoming Load:** Seven-day Google Calendar preview (titles/times, density: Light/Normal/Heavy)

2. **Recently Active:** Quick reassurance list ("touched in last X days") — only active activities

  * For each activity, show: objectives completed *this week* (e.g., "✓ 2 completed this week")

  * Display next 1-2 available objectives if defined (respects sequential ordering)

3. **Gently Inactive:** Calm, neutral list (e.g., “Quiet lately”), tap expands to dismissable list of MVAs

4. **Navigation Buttons:**

  * “Ideas/Shelf” (view and edit shelved/idea activities)

  * “All Activities” (archive/review, sort, filter)

5. **MVA Interaction:** Selecting MVA is optional and dismissable; marks as touched if completed

6. **Add Activity:** Quick button, supports all lifecycle states at creation (Idea, Active, etc.)

### **Activity Detail Screen**

* **Header:** Activity state (Active, Idea, Completed), last touched, category

* **Objective Section:**

  * List open objectives with status (“In progress,” “Complete—hide/show”)

  * Add/check off objective, archive completed with option to hide

* **Touchpoint Log:**

  * Timeline of all touch events, each with optional user note (“wrote chapter outline”)

  * Quick add: Mark as touched and attach note in one UI

* **State Management:**

  * Move activity between Idea/Shelf, Active, Completed—log transition events

  * Archive/unarchive objectives and touchpoints

### **Shelf/Ideas Screen**

* Filtered view—shows only activities in Idea/Shelf state

* Can add/edit activities, log new touchpoints/notes, or “graduate” to active

* No MVAs required, but user can brainstorm and capture re-entry ideas

---

## Success Metrics

### **User-Centric**

* **Objectives Completed:** Track number, categories, and frequency per user

* **Shelf → Active Graduation Rate:** Track how often users promote ideas/projects to active work

* **Historical Review Frequency:** Track engagement with activity/objective history/logs

* **Qualitative:** User reports lower cognitive/organizational burden; “Did you feel able to re-enter activities without guilt?” (in-app prompt)

### **Technical**

* **API Usage Patterns:** Frequency, typical agent-driven vs user-initiated actions, latency/success rate

* **Google Calendar Integration Reliability:** >99% consistent event loads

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

**Phase 5:**  

Google Calendar Integration

* OAuth2, event pulling, upcoming load display

**Phase 6:**  

Language Polish and Calm UX

* Copy refinement, error/empty state handling, onboarding

*API-first codebase from day one; AI/Agent API and documentation ready for rapid prototyping and later device sync.*

---

## Narrative

On Monday, I tap open the Personal Continuity app—not to be reminded of all I “should” do, but to see: Where am I? My upcoming week unfolds, not as a grind but as an environment. My creative project is gently waiting, “quiet lately” not “overdue.” I check a simple MVA—or dismiss it for now. Shelf projects and ideas are right there, ready for a note or an inspiration. At day’s end, I review objectives checked off (“finished the book,” “deployed that feature”) and see exactly when and what I touched, with notes to my future self. There’s no streak to break or shame to dodge—only continuity restored, again and again. The system adapts with me, and soon, even AI can help me keep my life in sync, gently.

---

**This blueprint preserves the anti-guilt philosophy and adds a robust, flexible structure for evolving personal continuity—combining MVAs, objectives, touchpoint logs, lifecycle states, and an API-ready for human or AI interaction.**
