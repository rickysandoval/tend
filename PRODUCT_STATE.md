# Product State — Personal Continuity App (tldr)

> Last updated: 2026-02-11 (after Phase 12 completion)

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
| Activity Detail | `/activity/[id]` | Tap any activity card from Overview, Shelf, All Activities, or Life Area detail |
| All Activities | `/all-activities` | "See All Activities" link on Overview |
| Life Area Detail | `/life-area/[id]` | Tap life area name on Overview or All Activities |
| Not Found | `+not-found` | Invalid routes |

---

## Overview Screen (`app/(tabs)/index.tsx`)

**What it shows:**
1. **Header**: "Your Continuity" + "Active activities at a glance"
2. **Upcoming Calendar Events** (if Google Calendar connected): Events grouped by day for next 7 days. Silently hidden if not connected.
3. **"This Week" reflection card** (always visible, contextual)
4. **"What's Next?" gentle suggestions** (below This Week)
5. **Life area sections**: Active activities grouped by life area with colored headers
6. **"See All Activities"** link at the bottom

**Life area grouping:**
- Activities grouped under collapsible life area sections with accent-colored headers
- Default state: all sections collapsed
- Collapsed header shows: area name + recency (left), count + chevron (right), "N activities · M quiet" below
- Quiet areas (all activities gently inactive) get softer visual treatment (reduced opacity)
- Activities without a life area grouped under "Other" (sorted last)
- Expand/collapse state is session-persisted (resets on app restart)

**"This Week" reflection card:**
- Speaks in life area terms: "This week you connected with Music and Projects"
- Quiet areas mentioned gently: "Self Care has been quiet — ready when you are"
- Single-activity areas use the activity name instead of area name
- Quiet week: "A quiet week. That's okay too."
- Derives from `lastTouchedAt` (last 7 days). Hidden when no activities.

**"What's Next?" gentle intentions section:**
- Groups suggestions by quiet life area: "Music · 2d ago"
- Shows active activities NOT touched in the last 7 days as tappable chips
- "Anything you'd like to reconnect with?"
- Hidden when all active activities were touched this week
- Tapping navigates to activity detail

**Quiet activity prompts (within expanded life area sections):**
- Gently inactive activities show QuietActivityPromptCard (dismissable)
- Quick-touch icon on the right edge
- Dismissed prompts fall back to regular activity cards (dimmed)
- Dismiss state is session-only

**Empty states:**
- Zero activities: "Welcome to your continuity space" + "Tap + to start something new"
- No recently active: "All quiet here" + "Touch an activity to see it show up"

**Floating Action Button ("+"):**
- Visible on both Overview and Shelf tabs (bottom-right)
- Opens creation sheet with three-step flow:
  1. Fork choice: "Something I'm doing" (active) / "An idea for later" (idea)
  2. Name text input with confirm button
  3. Optional life area picker (existing areas as colored chips + "New area" + "Skip")
- Selecting an existing area → "Start tracking" / "Save idea" to create
- Typing a new area name → auto-creates life area entity via API → creates activity
- Skipping → creates activity without life area
- Optimistic insert → navigates to new activity's detail

**Interactions:**
- Tap life area header → expand/collapse section
- Tap life area name (underlined) → navigate to life area detail page
- Tap activity card → navigate to activity detail
- Quick touch (from prompt) → creates touchpoint with `source: "mva"` (displays as "Quick touch")
- Dismiss → hides prompt for session, shows regular card
- "See All Activities" → navigate to All Activities screen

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

## All Activities Screen (`app/all-activities.tsx`)

**What it shows:**
- All activities across ALL states (active, idea, completed, archived)
- Grouped by life area with colored accent dot headers
- State filter chips: Active, Ideas, Completed, Archived, All

**Interactions:**
- Tap filter chip → filter activities by state
- Tap activity card → navigate to activity detail
- Life area headers are non-interactive (static grouping display)

**Access:** "See All Activities" link at the bottom of the Overview screen.

---

## Life Area Detail Screen (`app/life-area/[id].tsx`)

**What it shows:**
- **Hero zone**: Life area name (large), color accent (left border), activity count badge, last touched across all activities
- **Activities by state**: Active, Ideas, Completed, Archived sections (only non-empty sections shown)
- Each activity card shows name, last touched, and the area's accent color

**Navigation entry points:**
- Tap a life area name (underlined, dotted) on the Overview screen section header
- Tap a life area header row on the All Activities screen (with chevron indicator)
- "Other" / uncategorized areas are not navigable (no backend ID)

**Empty state:** "No activities in this area" + "Create an activity and assign it to this life area"

**Interactions:**
- Tap activity card → navigate to activity detail

---

## Activity Detail Screen (`app/activity/[id].tsx`)

**3-layer visual hierarchy + header admin menu:**

**1. HERO zone (top):**
- Activity name (large, generous spacing)
- Life area color accent (colored badge with area name)
- State badge (colored pill: blue for normal, amber if overdue)
- Last touched relative time (e.g., "Touched today", "3 days ago", "No touch history yet")

**2. PRIMARY zone:**
- Quick Touch + Note as the most prominent interactive element
- "Add Touchpoint" form: "Quick Touch" button + expandable note input

**3. DEPTH zone:**
- **Objectives section** (card-based, not checkboxes):
  - Grouped by status: open first, then collapsible completed and archived sections
  - Each objective shows label + action buttons:
    - Open → "Complete" (✓) and "Archive" (📦)
    - Completed → "Reopen" (↩) and "Archive" (📦)
    - Archived → "Reopen" (↩)
  - Inline "Add objective" form at the bottom (empty input shows feedback)
  - Empty state: "No objectives yet — add one when you're ready"
- **Touchpoint Timeline section:**
  - Reverse chronological list
  - Each entry shows: relative time, source badge (manual/quick touch/agent/fitbit), optional note
  - Long-press touchpoint → opens edit sheet (timestamp + note editable)
  - Web: hover-revealed edit button (no long-press needed)
  - Empty state: "No touchpoints recorded yet"

**Admin menu ("⋯" button in header, opens bottom sheet):**
- Edit name (inline text input)
- Life area picker (chip-based: existing areas + "+ New area" + "None")
- Reconnect rhythm — gentle interval presets: "Every few days" (3d) / "Weekly" (7d) / "Twice a month" (14d) / "Monthly" (30d) / "No nudges" (null)
- State transitions — shows only valid transitions for the current state:
  - Active → "Mark as complete" / "Move to shelf — it'll be here when you're ready" / "Archive — you can always bring it back"
  - Idea → "Start working on this" / "Archive"
  - Completed → "Pick this back up" / "Archive"
  - Archived → "Bring this back" / "Move to ideas"
- Delete activity — buried in danger zone with confirmation dialog

---

## Data Model

### Life Area
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | Stable identifier |
| userId | uuid | Owner (user-scoped) |
| name | string | Required, trimmed, non-empty |
| color | string? | Palette key name (e.g., "rose", "amber") |
| sortOrder | integer? | For future manual reordering |
| createdAt | datetime | Immutable |
| updatedAt | datetime | Auto-updated |

**Uniqueness:** Per-user, case-insensitive name uniqueness (via DB index on `lower(trim(name))`).

### Activity
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | Stable identifier |
| userId | uuid | Owner (user-scoped) |
| name | string | Required |
| lifeAreaId | uuid? | FK to `life_areas`, nullable, `on delete set null` |
| category | string? | **Deprecated** — kept for transition; use `lifeAreaId` |
| state | `idea \| active \| completed \| archived` | Lifecycle state |
| lastTouchedAt | datetime? | Updated when touchpoint created/edited |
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
| source | `manual \| mva \| agent \| fitbit` | How it was created (mva → "Quick touch" in UI) |

**Touchpoints are append-only for existence** (cannot be deleted). `timestamp` and `note` fields can be edited; `source` and `activityId` are immutable after creation.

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

### Life Areas
| Method | Path | Description |
|--------|------|-------------|
| GET | `/life-areas` | List life areas for current user |
| POST | `/life-areas` | Create (idempotent by name — returns existing if match) |
| GET | `/life-areas/:lifeAreaId` | Get one |

### Activities
| Method | Path | Description |
|--------|------|-------------|
| GET | `/activities` | List (filterable by `state`, `lifeAreaId`) |
| POST | `/activities` | Create (accepts `lifeAreaId`) |
| GET | `/activities/:id` | Get one |
| PATCH | `/activities/:id` | Update fields (accepts `lifeAreaId`) |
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
| PATCH | `/touchpoints/:id` | Edit `timestamp` and `note` only |
| DELETE | `/touchpoints/:id` | Blocked (returns 400 — append-only for existence) |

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
| `LifeAreaSection` | Overview | Collapsible life area section with colored header, activity cards, quiet-activity prompts |
| `ActivityCard` | Overview, All Activities | Tappable card showing name, life area color, state, last touched |
| `ShelfActivityCard` | Shelf | Card with Activate + Log Touch actions |
| `QuietActivityPromptCard` | Overview (within LifeAreaSection) | Gentle prompt with quick-touch icon, dismiss |
| `CreateActivityFAB` | Overview, Shelf | Floating "+" button opening creation sheet |
| `CreateActivitySheet` | FAB modal | Three-step creation: fork → name → life area picker |
| `EditActivitySheet` | Detail (bottom sheet) | Admin: name, life area picker, interval, transitions, delete |
| `EditTouchpointSheet` | Detail (bottom sheet) | Edit touchpoint timestamp + note |
| `ThisWeekCard` | Overview | Life-area-level reflection: areas connected with this week |
| `WhatsNextSection` | Overview | Life-area-grouped suggestions for untouched activities |
| `FocusList` | Detail | Card-based objectives grouped by status |
| `TouchpointTimeline` | Detail | Reverse-chrono list with long-press/hover edit |
| `AddTouchpointForm` | Detail | Quick Touch + optional note |
| `UpcomingEvents` | Overview | Day-grouped calendar events |
| `MutationErrorBanner` | All screens | Inline error with dismiss |
| `StateViews` | All screens | `LoadingView`, `EmptyView`, `ErrorView` |

---

## Design Tokens

**Palette (light mode — follows 60-30-10 structure):**
- Primary (dominant): text, surface, background — `#111827`, `#ffffff`, `#f8f8f6`
- Secondary (structure): border — `#e5e7eb`
- Accent (interactive): `#4F46E5` (indigo-600) — buttons, links, tab bar, FAB
- Semantic: statusActive `#5B7B6A`, success `#059669`, warning `#d97706`
- Life area colors: contextual only — section headers, activity card left border. Not used for dots, chips, or summaries.

Dark mode tokens exist in code but are not used anywhere.

---

## Known Gaps (Not Yet Built)

### ~~Phase 7~~ ✅ ~~Phase 8~~ ✅ ~~Phase 9~~ ✅ ~~Phase 10~~ ✅ ~~Phase 11~~ ✅ ~~Phase 12~~ ✅
All phases through 12 are complete. Key milestones: self-sufficient CRUD (P7), life area grouping + visual identity (P8), polish/fixes (P9), local data durability (P10), post-playtest UX fixes (P11), life areas as backend entity (P12).

### Remaining Gaps (see ROADMAP.md for full details)
- **Life area management UI** — No standalone screen to rename, recolor, reorder, or delete life areas. Changes happen implicitly through activity create/edit flows. The life area detail page shows activities but has no edit/admin capabilities for the area itself.
- **Drop `activities.category`** — Deprecated field still in schema; can be removed once all clients use `lifeAreaId` exclusively.
- ~~**`ThisWeekCard` / `WhatsNextSection` migration**~~ — Migrated to `lifeAreaId` + `lifeAreas` for consistent color mapping.
- **Per-activity MVAs** — Original PRD concept of customizable small actions per activity; deferred to roadmap. Current quiet-activity prompt is a generic quick-touch affordance.
- **Google Calendar connect UI** — OAuth flow exists in API but no mobile screen to initiate it.
- **Settings/Preferences screen** — No way to configure anything.
- **Search activities** — All Activities screen adds filtering but not text search.
- **Dark mode** — Tokens defined, not wired.
- **Multi-user authentication** — Architecture supports it, no auth UI exists.
- **Onboarding / first-run experience** — Shaped direction exists, deferred past Phase 8.
- **Notifications** — Not implemented. Requires very careful calm-test thinking.
- **Offline support** — Architecture supports it, not implemented.
- **Data export** — No way to get data out.
- **Activity type awareness** — Hobby vs. project distinction; deferred.
- **Activity reordering** — No manual sort order.
- **Weekly reflection journal (Tier 3)** — Deeper journaling, deferred pending life-area reflection validation.
- **Agent/AI integration** — API is designed for it (`source: "agent"` exists), no agent client built.
- **OAuth token encryption at rest** — Google Calendar and Fitbit tokens are stored as plaintext in Postgres. Acceptable at personal scale (few users, read-only scopes, Supabase RLS + service role isolation). Should be encrypted (application-level AES-256-GCM or `pgcrypto`) before opening to a wider user base or adding write-access scopes.

---

## Technical Constraints for Product Decisions

- Adding a new screen requires a new file in `apps/mobile/app/` (file-based routing).
- Adding a new tab requires updating `app/(tabs)/_layout.tsx`.
- New data entities require: domain types → OpenAPI schema → DB migration → API routes → mobile hooks → UI.
- Touchpoints are append-only for existence (cannot delete). Timestamp and note can be edited; source and activityId are immutable.
- Activity state transitions are governed by a state machine — not all transitions are valid.
- Calendar integration requires Google OAuth credentials configured on the API server.
- All data is user-scoped — no sharing, collaboration, or public features.
- Life areas have per-user, case-insensitive name uniqueness enforced at DB level.
- `POST /life-areas` is idempotent — same name returns the existing entity rather than creating a duplicate.
- Life area colors are stored as palette key names in the DB; the mobile app resolves them via `resolveLifeAreaColor` (stored → hash fallback).
