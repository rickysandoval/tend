# Product State — Personal Continuity App (tldr)

> Last updated: 2026-02-20

This document describes what the app can do today — screens, interactions, data model, and known gaps. It's the single reference for product ideation so conversations stay grounded in reality.

**Screenshots:** Current UI is captured in `apps/mobile/product-screenshots/` (e.g. `tend_overview.png`, `tend_thread.png`, `tend_life-area.png`, `thread_app-settings.png`, `thread_tune-visualization.png`). Use these to validate copy and layout when updating this doc.

## What the App Is

A calm, anti-guilt continuity hub for solo users. It helps you track what you're working on, what's gone quiet, and what you're incubating — without pressure, streaks, or shame.

**Primary persona:** Creative knowledge worker juggling personal projects, hobbies, learning, and life.

**Philosophy:** Presence over progress. Touching a thread IS the value.

---

## Screens and Navigation

### Tab Bar (2 tabs)
| Tab | Icon | Screen |
|-----|------|--------|
| Overview | home | Active threads at a glance (header: "Tend" + settings gear) |
| Shelf | lightbulb | Shelved/idea threads |

### Additional Screens
| Screen | Route | Access |
|--------|-------|--------|
| Thread Detail | `/thread/[id]` | Tap any thread card from Overview, Shelf, All Threads, or Life Area detail |
| All Threads | `/all-threads` | "See All Threads" link on Overview |
| Life Area Detail | `/life-area/[id]` | Tap life area name on Overview or All Threads; header has settings gear |
| Settings | `/settings` | Gear icon in tab header (Overview/Shelf) |
| Viz tuning | `/tune-v2` | Settings → Development → "Viz tuning" |
| Not Found | `+not-found` | Invalid routes |

---

## Overview Screen (`app/(tabs)/index.tsx`)

**What it shows:**
1. **Header**: App title "Tend" (left) + settings gear (right). Below the header, first card title: "Your Continuity" with subtitle "Active threads at a glance."
2. **"This Week" reflection card** (contextual): "You connected with …" / "… have been quiet — ready when you are."
3. **"What's Next?" gentle suggestions**: "Anything you'd like to reconnect with?" with tappable thread chips by life area.
4. **Activity circle visualization**: Bubble chart of life areas by recent activity; "Your continuity at a glance." Tappable circles open life area detail. Filter control to include/exclude areas from the chart (persisted).
5. **Life area sections**: Collapsible sections with colored headers; thread count and "N quiet" where relevant.
6. **"See All Threads"** link at the bottom.

*(Google Calendar / upcoming events are not in the current product plan; see ROADMAP.md for possible future integration.)*

**Life area grouping:**
- Threads grouped under collapsible life area sections with accent-colored headers
- Default state: all sections collapsed
- Collapsed header shows: area name + recency (left), count + chevron (right), "N threads · M quiet" below
- Quiet areas (all threads gently inactive) get softer visual treatment (reduced opacity)
- Threads without a life area grouped under "Other" (sorted last)
- Expand/collapse state is session-persisted (resets on app restart)

**"This Week" reflection card:**
- Speaks in life area terms: "This week you connected with Music and Projects"
- Quiet areas mentioned gently: "Self Care has been quiet — ready when you are"
- Single-thread areas use the thread name instead of area name
- Quiet week: "A quiet week. That's okay too."
- Derives from `lastTouchedAt` (last 7 days). Hidden when no threads.

**"What's Next?" gentle intentions section:**
- Groups suggestions by quiet life area: "Music · 2d ago"
- Shows active threads NOT touched in the last 7 days as tappable chips
- "Anything you'd like to reconnect with?"
- Hidden when all active threads were touched this week
- Tapping navigates to thread detail

**Quiet thread prompts (within expanded life area sections):**
- Gently inactive threads show QuietThreadPromptCard (dismissable)
- Quick-touch icon on the right edge
- Dismissed prompts fall back to regular thread cards (dimmed)
- Dismiss state is session-only

**Empty states:**
- Zero threads: "Welcome to your continuity space" + "Tap + to start something new"
- No recently active: "All quiet here" + "Touch a thread to see it show up"

**Floating action button ("+"):**
- Single FAB on Overview and Shelf (bottom-right).
- Opens creation sheet with three-step flow:
  1. Fork choice: "Something I'm doing" (active) / "An idea for later" (idea)
  2. Name text input with confirm button
  3. Optional life area picker (existing areas as colored chips + "New area" + "Skip")
- Selecting an existing area → "Start tracking" / "Save idea" to create
- Typing a new area name → auto-creates life area entity via API → creates thread
- Skipping → creates thread without life area
- Optimistic insert → navigates to new thread's detail

**Interactions:**
- Tap life area header → expand/collapse section
- Tap life area name (underlined) → navigate to life area detail page
- Tap thread card → navigate to thread detail
- Quick touch (from prompt) → creates touchpoint with `source: "mva"` (displays as "Quick touch")
- Dismiss → hides prompt for session, shows regular card
- "See All Threads" → navigate to All Threads screen

---

## Shelf / Ideas Screen (`app/(tabs)/shelf.tsx`)

**What it shows:**
- All threads in `idea` state
- Each card shows name, life area badge, last touched timestamp

**Empty state:** "No ideas yet" + "Tap + to capture one whenever inspiration strikes"

**Interactions per card:**
- Tap → navigate to thread detail
- "Activate" button → transitions thread from `idea` → `active` (optimistic)
- "Log Touch" button → creates touchpoint without changing state

---

## All Threads Screen (`app/all-threads.tsx`)

**What it shows:**
- All threads across ALL states (active, idea, completed, archived)
- Grouped by life area with colored accent dot headers
- State filter chips: Active, Ideas, Completed, Archived, All

**Interactions:**
- Tap filter chip → filter threads by state
- Tap thread card → navigate to thread detail
- Life area headers are non-interactive (static grouping display)

**Access:** "See All Threads" link at the bottom of the Overview screen.

---

## Life Area Detail Screen (`app/life-area/[id].tsx`)

**What it shows:**
- **Header**: Life area name + settings (gear) button.
- **Hero zone**: Life area name (large), color accent (left border), thread count badge, "Last touched …" across all threads.
- **Recent touchpoints**: "Recent touchpoints (N)" for last 7 days; initial list (e.g. 5) with "Show more" to expand. Each row shows thread name and relative time.
- **Activity circle viz**: " [Area name] at a glance" — bubble chart of threads in this area by activity; tappable to open thread.
- **Threads by state**: Active, Ideas, Completed, Archived sections (only non-empty sections shown). Each thread card shows name and last touched.

**Navigation entry points:**
- Tap a life area name (underlined) on the Overview section header or on All Threads.
- "Other" / uncategorized areas are not navigable (no backend ID).

**Life area settings (gear → bottom sheet):**
- Edit **name** (text input) and **color** (palette; "Change" to pick). Save applies PATCH to life area.

**Empty state:** "No threads in this area" + "Create a thread and assign it to this life area"

**Interactions:**
- Tap thread card → navigate to thread detail. Tap gear → open life area settings sheet.

---

## Thread Detail Screen (`app/thread/[id].tsx`)

**3-layer visual hierarchy + header admin menu:**

**1. HERO zone (top):**
- Thread name (large, generous spacing)
- Life area color accent (colored badge with area name)
- State badge (colored pill: blue for normal, amber if overdue)
- Last touched relative time (e.g., "Touched today", "3 days ago", "No touch history yet")

**2. PRIMARY zone:**
- "What did you do? (optional)" note input with **Quick touch** and **Log** buttons (Log submits with optional note).

**3. DEPTH zone:**
- **Current Objectives**: Card-based; "Add" for new objective. Tapping an objective opens an action sheet with:
  - **Archive** (move out of active list) and **Delete** (permanent). Open objectives also offer **Complete** (✓) and **Archive** from the card.
  - Completed/archived sections are collapsible; archived can be reopened or deleted from sheet.
- **Touch history (N)**: Reverse-chronological list; each entry shows relative time, source badge (Manual, Quick touch, agent, fitbit, etc.), optional note. Long-press (or web hover) → edit sheet: date, time, note; **Save** / **Cancel**; **Remove from timeline** (delete touchpoint with confirmation).

**Admin menu ("⋯" in header, opens bottom sheet):**
- **NAME**, **LIFE AREA**, **RECONNECT RHYTHM** — editable (name text input; life area chip picker with existing + "New area" + "None"; rhythm presets: Every few days / Weekly / Twice a month / Monthly / No nudges).
- **MOVE THIS THREAD** — valid state transitions only: Active → "Mark as complete" / "Move to shelf — it'll be here when you're ready" / "Archive — you can always bring it back"; Idea → "Start working on this" / "Archive"; etc.
- **Remove this thread** — danger zone with confirmation.

---

## Settings Screen (`app/settings.tsx`)

**Access:** Gear icon in the tab bar header (Overview and Shelf).

**Sections:**
- **Integrations:** Fitbit — "Connect" (or status when connected). OAuth callback redirects to Settings.
- **Development:** "Viz tuning" — opens the Viz tuning screen (sliders for circle algorithm).
- **Account:** "Sign out" when authenticated, or "Dev mode — no account" when using dev auth.
- **About:** App version, Platform (e.g. web, android, ios).

---

## Viz Tuning Screen (`app/tune-v2.tsx`)

**Access:** Settings → Development → Viz tuning.

**Purpose:** Adjust the activity circle-pack algorithm used on Overview and Life Area detail. Changes preview live on the screen; **Save** persists, **Revert** discards unsaved changes, **Defaults** restores factory values.

**Parameters (summary):** Scoring (e.g. half-life days, cutoff days), compression (spread), absolute reference (anchor rate, relative weight), circle sizing (min/max radius in px). Previews show "By Life Area" and "By Thread" (with life area filter) plus score/blend/radius tables.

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

### Thread
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | Stable identifier |
| userId | uuid | Owner (user-scoped) |
| name | string | Required |
| lifeAreaId | uuid? | FK to life_areas; null = uncategorized ("Other") |
| state | `idea \| active \| completed \| archived` | Lifecycle state |
| lastTouchedAt | datetime? | Updated when touchpoint created/edited |
| gentleIntervalDays | integer? | Default: 7 days |
| createdAt | datetime | Immutable |
| updatedAt | datetime | Auto-updated |

### Thread State Machine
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
| threadId | uuid | Parent thread |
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
| threadId | uuid | Parent thread |
| userId | uuid | Owner |
| timestamp | datetime | When the touch happened |
| note | string? | Optional context |
| source | `manual \| mva \| agent \| fitbit` | How it was created (mva → "Quick touch" in UI) |

Touchpoints can be **deleted** (e.g. accidental add, or undoing an objective-completion touchpoint). `timestamp` and `note` can be edited; `source` and `threadId` are immutable after creation. On delete, the thread's `lastTouchedAt` is recomputed server-side.

*(Google Calendar Token table and calendar API exist in the codebase but are not part of the current product plan; see ROADMAP.md for calendar as a possible future integration.)*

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
| GET | `/objectives` | List (filterable by `threadId`) |
| POST | `/objectives` | Create |
| GET | `/objectives/:id` | Get one |
| PATCH | `/objectives/:id` | Update (label, status) |
| DELETE | `/objectives/:id` | Delete |

### Touchpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | `/touchpoints` | List (filterable by `threadId`) |
| POST | `/touchpoints` | Create |
| GET | `/touchpoints/:id` | Get one |
| PATCH | `/touchpoints/:id` | Edit `timestamp` and `note` only |
| DELETE | `/touchpoints/:id` | Remove touchpoint; thread `lastTouchedAt` recomputed |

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
| `TendTitle` | Tab header | App branding "Tend" in header |
| `LifeAreaSection` | Overview | Collapsible life area section with colored header, thread cards, quiet-thread prompts |
| `ActivityCard` / `ThreadCard` | Overview, All Threads, Life Area | Tappable card: name, life area color, state, last touched |
| `ShelfActivityCard` | Shelf | Card with Activate + Log Touch actions |
| `QuietActivityPromptCard` | Overview (within LifeAreaSection) | Gentle prompt with quick-touch icon, dismiss |
| `CreateThreadFAB` | Overview, Shelf | Floating "+" opening creation sheet |
| `CreateActivitySheet` | FAB modal | Three-step creation: fork → name → life area picker |
| `EditThreadSheet` | Thread Detail (⋯ menu) | Admin: name, life area, reconnect rhythm, state transitions, delete thread |
| `EditTouchpointSheet` | Thread Detail | Edit touchpoint date, time, note; "Remove from timeline" (delete) |
| `ObjectiveActionSheet` | Thread Detail (tap objective) | Objective actions: Complete, Archive, Reopen, Delete |
| `LifeAreaSettingsSheet` | Life Area Detail (gear) | Edit life area name and color |
| `ThisWeekCard` | Overview | Life-area reflection: "You connected with …" / "… quiet — ready when you are" |
| `WhatsNextSection` | Overview | "Anything you'd like to reconnect with?" chips by life area |
| `ActivityCircleViz` | Overview, Life Area Detail | Bubble chart by activity; filter (Overview); tappable circles |
| `ChartFilterSheet` | Overview | Include/exclude life areas from circle viz (persisted) |
| `FocusList` | Thread Detail | Card-based objectives; add, complete, archive, reopen, delete |
| `TouchpointTimeline` | Thread Detail | Reverse-chrono touch history; long-press/hover → edit sheet |
| `AddTouchpointForm` | Thread Detail | "What did you do? (optional)" + Quick touch / Log |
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
- **Life area management (partial)** — Life area **name and color** are editable via the gear sheet on Life Area detail. No standalone management screen, no reorder, no delete life area.
- **Drop `threads.category` (DB column)** — API and types use `lifeAreaId` only; DB column can be dropped in a future migration if desired.
- ~~**`ThisWeekCard` / `WhatsNextSection` migration**~~ — Migrated to `lifeAreaId` + `lifeAreas` for consistent color mapping.
- **Per-activity MVAs** — Original PRD concept of customizable small actions per activity; deferred to roadmap. Current quiet-activity prompt is a generic quick-touch affordance.
- **Google Calendar** — Not in current product plan; API exists but calendar and connect UI are deferred to ROADMAP as a maybe.
- **Settings** — Settings screen exists (Integrations, Development/Viz tuning, Account, About). No user preferences beyond viz tuning and integrations.
- **Search activities** — All Threads has state filter chips but no text search by name.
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
- Touchpoints can be deleted (DELETE); timestamp and note can be edited. Source and threadId are immutable. On delete, thread lastTouchedAt is recomputed.
- Activity state transitions are governed by a state machine — not all transitions are valid.
- Calendar is not in the current product plan (see ROADMAP). If added later, integration would require Google OAuth credentials on the API server.
- All data is user-scoped — no sharing, collaboration, or public features.
- Life areas have per-user, case-insensitive name uniqueness enforced at DB level.
- `POST /life-areas` is idempotent — same name returns the existing entity rather than creating a duplicate.
- Life area colors are stored as palette key names in the DB; the mobile app resolves them via `resolveLifeAreaColor` (stored → hash fallback).
