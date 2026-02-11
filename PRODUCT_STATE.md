# Product State — Personal Continuity App (tldr)

> Last updated: 2026-02-11 (after Phase 6 completion)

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
- Zero activities: "Welcome to your continuity space" + "Add an activity from the Shelf tab to get started — there's no rush"
- No recently active: "All quiet here" + "Touch an activity to see it show up"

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

**Empty state:** "No shelved activities yet" + "Ideas and paused projects will live here — ready when you are"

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

**What's NOT on this screen:**
- ❌ Cannot change activity state (no archive/complete/shelve buttons)
- ❌ Cannot edit activity name, category, or gentle interval
- ❌ Cannot delete the activity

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

### Critical for Usable Product
- **⚠️ Create Activity UI** — Users cannot create activities from the app. Only API exists.
- **⚠️ Edit Activity UI** — Cannot change name, category, or gentle interval from the app.
- **⚠️ Activity state transitions from Detail** — No way to archive, complete, or shelve from the detail screen.

### Important for Complete Experience
- **Delete Activity UI** — API supports it but no UI.
- **Google Calendar connect UI** — OAuth flow exists in API but no mobile screen to initiate it.
- **Settings/Preferences screen** — No way to configure anything.
- **Search or filter activities** — No discovery mechanism beyond the two tabs.
- **Dark mode** — Tokens defined, not wired.

### Nice to Have / Future
- **Onboarding / first-run experience** — Just an empty state today.
- **Notifications** — Not implemented. Requires very careful calm-test thinking.
- **Offline support** — Architecture supports it, not implemented.
- **Multi-device sync** — IDs and timestamps designed for it, not implemented.
- **Data export** — No way to get data out.
- **Category management** — Categories exist as free-text, no predefined list or management UI.
- **Activity reordering** — No manual sort order.
- **Weekly/monthly reflection** — No summary or review features.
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
