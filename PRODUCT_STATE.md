# Product State — Personal Continuity App (tldr)

> Last updated: 2026-02-11 (after Phase 7 completion)

This document describes what the app can do today — screens, interactions, data model, and known gaps. It's the single reference for product ideation so conversations stay grounded in reality.

## What the App Is

A calm, anti-guilt continuity hub for solo users. It helps you track what you're working on, what's gone quiet, and what you're incubating — without pressure, streaks, or shame.

**Primary persona:** Creative knowledge worker juggling personal projects, hobbies, learning, and life.

**Philosophy:** Presence over progress. Touching an activity IS the value.

---

## Screens and Navigation

### Tab Bar (2 tabs)
| Tab | Icon | Screen |
|-----|------|--------|
| Overview | 🏠 home | Active activities at a glance |
| Shelf / Ideas | 💡 lightbulb | Shelved/idea activities waiting for the right moment |

### Additional Screens
| Screen | Route | Access |
|--------|-------|--------|
| Activity Detail | `/activity/[id]` | Tap any activity card from Overview or Shelf |
| Not Found | `+not-found` | Invalid routes |

---

## Overview Screen (`app/(tabs)/index.tsx`)

**What it shows:**
1. **Header**: "Your Continuity" + "Active activities at a glance"
2. **Upcoming Calendar Events** (if Google Calendar connected): Events grouped by day for next 7 days. Silently hidden if not connected.
3. **Recently Active**: Activities touched within their gentle interval (default 7 days)
4. **Ready to Reconnect**: Activities that have been quiet longer than their interval
   - Shows **MVA prompt cards** (dismissable) with "Quick Touch" and "+ Note" buttons
   - Dismissed MVA cards fall back to regular activity cards
   - Dismiss state is session-only (resets on app restart)

**Empty states:**
- Zero activities: "Welcome to your continuity space" + "Tap + to start something new"
- No recently active: "All quiet here" + "Touch an activity to see it show up"

**"This Week" reflection card (always visible, contextual):**
- Active week: "You reconnected with Guitar, Writing, and Spanish."
- Quiet week: "A quiet week. That's okay too."
- Derives from `lastTouchedAt` (last 7 days). Hidden when no activities.

**"What's Next?" gentle intentions section (below This Week):**
- Shows active activities NOT touched in the last 7 days as tappable chips
- "Anything you'd like to reconnect with?"
- Hidden when all active activities were touched this week
- Tapping navigates to activity detail

**Floating Action Button ("+"):**
- Visible on both Overview and Shelf tabs (bottom-right)
- Opens creation sheet with two-step flow:
  1. Fork choice: "Something I'm doing" (active) / "An idea for later" (idea)
  2. Name-only text input with confirm button
- Optimistic insert → navigates to new activity's detail

**Interactions:**
- Tap activity card → navigate to detail
- MVA Quick Touch → creates touchpoint with `source: "mva"`
- MVA + Note → creates touchpoint with note and `source: "mva"`
- MVA Dismiss → hides prompt for session, shows regular card

---

## Shelf / Ideas Screen (`app/(tabs)/shelf.tsx`)

**What it shows:**
- All activities in `idea` state
- Each card shows name, category badge, last touched timestamp

**Empty state:** "No ideas yet" + "Tap + to capture one whenever inspiration strikes"

**Interactions per card:**
- Tap → navigate to activity detail
- "Activate" button → transitions activity from `idea` → `active` (optimistic)
- "Log Touch" button → creates touchpoint without changing state

---

## Activity Detail Screen (`app/activity/[id].tsx`)

**Header section:**
- Activity name (large)
- State badge (colored pill: blue for normal, amber if overdue)
- Category (if set)
- Last touched relative time (e.g., "Touched today", "3 days ago", "No touch history yet")

**Objectives section:**
- Grouped by status: open first, then collapsible completed and archived sections
- Each objective shows label + action buttons:
  - Open → "Complete" (✓) and "Archive" (📦)
  - Completed → "Reopen" (↩) and "Archive" (📦)
  - Archived → "Reopen" (↩)
- Inline "Add objective" form at the bottom
- Empty state: "No objectives yet — add one when you're ready"

**Touchpoint Timeline section:**
- Reverse chronological list
- Each entry shows: relative time, source badge (manual/mva/agent), optional note
- "Add Touchpoint" form: "Quick Touch" button + expandable note input
- Empty state: "No touchpoints recorded yet"

**Settings section (collapsed by default via "⋯" toggle):**
- Edit name (inline text input, auto-saves on blur)
- Edit category (inline text input)
- Reconnect rhythm — gentle interval presets: "Every few days" (3d) / "Weekly" (7d) / "Twice a month" (14d) / "Monthly" (30d) / "No nudges" (null)
- Delete activity — buried in danger zone with confirmation dialog

**State Transitions ("Actions" section):**
- Shows only valid transitions for the current state
- Copy follows calm philosophy:
  - Active → "Mark as complete" / "Move to shelf — it'll be here when you're ready" / "Archive — you can always bring it back"
  - Idea → "Start working on this" / "Archive"
  - Completed → "Pick this back up" / "Archive"
  - Archived → "Bring this back" / "Move to ideas"

---

## Data Model

### Activity
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | Stable identifier |
| userId | uuid | Owner (user-scoped) |
| name | string | Required |
| category | string? | Optional grouping |
| state | `idea \| active \| completed \| archived` | Lifecycle state |
| lastTouchedAt | datetime? | Updated when touchpoint created |
| gentleIntervalDays | integer? | Default: 7 days |
| createdAt | datetime | Immutable |
| updatedAt | datetime | Auto-updated |

### Activity State Machine
```
idea ──→ active ──→ completed
  │         │  ↑        │
  │         │  └────────┘
  │         ↓
  └──→ archived ←── (all states)
  ↑                     │
  └─────────────────────┘
```
Valid transitions:
- `idea` → `active`, `archived`
- `active` → `idea`, `completed`, `archived`
- `completed` → `active`, `archived`
- `archived` → `idea`, `active`

### Objective
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | |
| activityId | uuid | Parent activity |
| userId | uuid | Owner |
| label | string | Description |
| status | `open \| completed \| archived` | |
| createdAt | datetime | |
| completedAt | datetime? | Set on completion |
| archivedAt | datetime? | Set on archive |

### Touchpoint
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | |
| activityId | uuid | Parent activity |
| userId | uuid | Owner |
| timestamp | datetime | When the touch happened |
| note | string? | Optional context |
| source | `manual \| mva \| agent` | How it was created |

**Touchpoints are append-only.** Cannot be updated or deleted (enforced at DB + API level).

### Google Calendar Token
| Field | Type | Notes |
|-------|------|-------|
| userId | uuid | Primary key, one token set per user |
| accessToken | string | Google OAuth access token |
| refreshToken | string | For token renewal |
| scope | string | Granted scopes |
| tokenType | string | Usually "Bearer" |
| expiryDate | datetime | When access token expires |

---

## API Endpoints

### Activities
| Method | Path | Description |
|--------|------|-------------|
| GET | `/activities` | List (filterable by `state`) |
| POST | `/activities` | Create |
| GET | `/activities/:id` | Get one |
| PATCH | `/activities/:id` | Update fields |
| DELETE | `/activities/:id` | Delete |
| POST | `/activities/:id/transitions` | Change state |

### Objectives
| Method | Path | Description |
|--------|------|-------------|
| GET | `/objectives` | List (filterable by `activityId`) |
| POST | `/objectives` | Create |
| GET | `/objectives/:id` | Get one |
| PATCH | `/objectives/:id` | Update (label, status) |
| DELETE | `/objectives/:id` | Delete |

### Touchpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | `/touchpoints` | List (filterable by `activityId`) |
| POST | `/touchpoints` | Create |
| GET | `/touchpoints/:id` | Get one |
| DELETE | `/touchpoints/:id` | Blocked (returns 400 — append-only) |

### Calendar
| Method | Path | Description |
|--------|------|-------------|
| GET | `/calendar/consent-url` | Google OAuth consent URL |
| POST | `/calendar/callback` | Exchange auth code for tokens |
| GET | `/calendar/status` | Connection status |
| GET | `/calendar/events` | Upcoming 7-day events |
| POST | `/calendar/disconnect` | Remove Google Calendar connection |

### Utility
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/me` | Current user info |
| POST | `/dev/auth` | Dev-only: get test auth token |

---

## UI Components Library

| Component | Used In | Purpose |
|-----------|---------|---------|
| `ActivityCard` | Overview | Tappable card showing name, category, state, last touched |
| `ShelfActivityCard` | Shelf | Card with Activate + Log Touch actions |
| `MvaPromptCard` | Overview | Gentle prompt with Quick Touch, + Note, Dismiss |
| `CreateActivityFAB` | Overview, Shelf | Floating "+" button opening creation sheet |
| `CreateActivitySheet` | FAB modal | Two-step creation: fork choice → name input |
| `EditActivitySection` | Detail | Collapsible settings for name, category, interval, delete |
| `ActivityTransitions` | Detail | Contextual state transition actions with calm copy |
| `ThisWeekCard` | Overview | Passive reflection: touched activities this week |
| `WhatsNextSection` | Overview | Gentle suggestions for untouched activities |
| `ObjectiveList` | Detail | Grouped list with add form |
| `ObjectiveItem` | Detail | Single objective with transition actions |
| `TouchpointTimeline` | Detail | Reverse-chrono list of touches |
| `AddTouchpointForm` | Detail | Quick Touch + optional note |
| `UpcomingEvents` | Overview | Day-grouped calendar events |
| `MutationErrorBanner` | All screens | Inline error with dismiss |
| `StateViews` | All screens | `LoadingView`, `EmptyView`, `ErrorView` |

---

## Design Tokens

**Palette (light mode — the only mode implemented):**
- Text: `#111827` (gray-900)
- Text Secondary: `#6b7280` (gray-500)
- Text Muted: `#9ca3af` (gray-400)
- Background: `#fafafa` (gray-50)
- Surface: `#ffffff`
- Tint/Accent: `#2563eb` (blue-600)
- Border: `#e5e7eb` (gray-200)
- Success: `#059669` (emerald-600)
- Warning: `#d97706` (amber-600)

Dark mode tokens exist in code but are not used anywhere.

---

## Known Gaps (Not Yet Built)

### ~~Phase 7 ("Make It Real")~~ ✅ Complete
All Phase 7 items have been implemented: Create Activity (FAB + sheet), Edit Activity (settings section), State Transitions (contextual actions), Delete Activity (confirmation dialog), "This Week" card, "What's Next?" suggestions, and empty state refresh.

### Addressed by Phase 8 ("Life Balance + Visual Identity")
- **Life area grouping** → P8-T02, P8-T06 (activities grouped by category as life areas on overview)
- **Detail screen visual hierarchy** → P8-T03 (hero/primary/depth/admin layers)
- **Objectives feel like todos** → P8-T04 (renamed to "Focuses" + visual softening)
- **Lifecycle actions too prominent** → P8-T05 (moved behind "⋯" menu)
- **Design language refresh** → P8-T01, P8-T08 (typography, spacing, life area colors)
- **"All Activities" view** → P8-T08 (grouped by life area, filterable by state)
- **"This Week" + "What's Next?" evolution** → P8-T07 (life-area-level language)
- **Life area in Create flow** → P8-T09 (optional area picker)

### Addressed by Phase 9 ("Polish & Fixes")
- **Quiet logic bug** → P9-T01 (new activities shown as quiet immediately; interval not respected)
- **"Focuses" naming** → P9-T02 (rename back to "Objectives" — original visual issue was checkboxes, now fixed)
- **Life area sections default expanded** → P9-T03 (default to collapsed + enriched header layout)
- **Admin menu buried at page bottom** → P9-T04 (move to header, open as bottom sheet)
- **Create flow extra tap on new area** → P9-T05 (auto-continue after entering new life area name)
- **Touchpoint editing** → P9-T06 (long-press to edit timestamp/note; relaxes append-only for edits, not deletes)

### Remaining Gaps (see ROADMAP.md for full details)
- **Per-activity MVAs** — Original PRD concept of customizable small actions per activity; generic prompts built, per-activity not yet.
- **Google Calendar connect UI** — OAuth flow exists in API but no mobile screen to initiate it.
- **Settings/Preferences screen** — No way to configure anything.
- **Search activities** — All Activities screen adds filtering but not text search.
- **Dark mode** — Tokens defined, not wired.
- **Multi-user authentication** — Architecture supports it, no auth UI exists.
- **Onboarding / first-run experience** — Shaped direction exists, deferred past Phase 8.
- **Notifications** — Not implemented. Requires very careful calm-test thinking.
- **Offline support** — Architecture supports it, not implemented.
- **Data export** — No way to get data out.
- **Life area management UI** — Phase 8 uses categories as areas; no dedicated management.
- **Life areas as backend entity** — Phase 8 is client-side only; backend elevation deferred.
- **Activity type awareness** — Hobby vs. project distinction; deferred (menu deprioritization is enough for now).
- **Activity reordering** — No manual sort order.
- **Weekly reflection journal (Tier 3)** — Deeper journaling, deferred pending life-area reflection validation.
- **Agent/AI integration** — API is designed for it (`source: "agent"` exists), no agent client built.

---

## Technical Constraints for Product Decisions

- Adding a new screen requires a new file in `apps/mobile/app/` (file-based routing).
- Adding a new tab requires updating `app/(tabs)/_layout.tsx`.
- New data entities require: domain types → OpenAPI schema → DB migration → API routes → mobile hooks → UI.
- Touchpoints are immutable — can't edit or delete after creation.
- Activity state transitions are governed by a state machine — not all transitions are valid.
- Calendar integration requires Google OAuth credentials configured on the API server.
- All data is user-scoped — no sharing, collaboration, or public features.
