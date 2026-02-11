# Product Roadmap — Future Features

> Ideas and directions we've discussed but intentionally deferred. Not commitments — just seeds so we don't lose them. Revisit periodically and promote to `TASKS.md` when the time is right.

## Legend

- 🌱 **Seed** — Raw idea, needs more thinking
- 🪴 **Shaped** — Direction is clear, ready to be scoped into tasks when prioritized
- ⏸️ **Parked** — Intentionally deferred (timing, complexity, or dependency reasons)

---

## First-Run / Onboarding Experience

- **Status:** 🪴 Shaped
- **Context:** Phase 7 includes an empty state refresh but not a full onboarding flow. The vision is a gentle welcome that sets the app's tone without a tutorial carousel.
- **Direction:**
  - Option B: Guided first activity — on first launch (zero activities), embed a creation form directly in the overview: "What's something you've been working on?" User types a name, taps go, and now the app makes sense.
  - Option C (stretch): A single philosophy-setting welcome screen before the guided creation. "This app doesn't track streaks. It doesn't judge. It just helps you pick up where you left off."
- **Why deferred:** Empty state fix in Phase 7 is sufficient for now. Onboarding adds scope and deserves its own design pass.

## Weekly Reflection Journal (Tier 3)

- **Status:** 🌱 Seed
- **Context:** Phase 7 includes Tier 1 (passive "This Week" card) and Tier 2 ("What's Next?" suggestions). Tier 3 goes deeper.
- **Direction:** End-of-week optional prompt to write a brief free-text reflection ("How did this week feel?"). Stored as a special touchpoint type or a new `reflection` entity. Could surface in a timeline view later.
- **Why deferred:** Introduces a new data concept and UI surface. Tier 1+2 should validate whether users engage with weekly rhythm features before investing in journaling.
- **Open questions:**
  - New entity vs. special touchpoint type?
  - When/how to prompt? Time-based? Manual?
  - Should reflections be tied to specific activities or be global?

## Multi-User Authentication

- **Status:** ⏸️ Parked
- **Context:** The app currently uses Supabase auth with a dev-only bypass. It works for a single user. The architecture (user-scoped data, JWT auth) already supports multiple users at the data layer.
- **Direction:** Proper auth flow — sign up, sign in, password reset, session management. Supabase Auth handles the heavy lifting; the mobile app needs login/signup screens and token management.
- **Why deferred:** The app is built for personal use right now. Multi-user support is a few phases out, but the data model is ready for it.
- **Prerequisites:**
  - Decide on auth providers (email/password, Google, Apple)
  - Design login/signup screens that match the calm aesthetic
  - Session persistence on mobile
  - Logout flow

## Search & Filter Activities

- **Status:** 🌱 Seed
- **Context:** No way to find activities beyond the two tabs (active vs. ideas). As activity count grows, discovery becomes a real problem.
- **Direction:** Search bar on Overview and/or a dedicated "All Activities" screen with filtering by state, category, and last touched. Start with simple text search on activity names.
- **Why deferred:** Not needed until users have enough activities. Phase 7 CRUD will increase activity volume, making this more relevant afterward.

## Dark Mode

- **Status:** 🪴 Shaped
- **Context:** Color tokens for dark mode already exist in code but are not wired to any UI. The design system is ready; it just needs to be activated.
- **Direction:** Wire dark mode tokens to system preference (auto) with an optional manual toggle in Settings.
- **Why deferred:** Cosmetic, not functional. Nice quality-of-life improvement but doesn't unlock new capability.
- **Prerequisites:** Settings screen (doesn't exist yet)

## Settings / Preferences Screen

- **Status:** 🌱 Seed
- **Context:** No user configuration surface exists. Needed as a prerequisite for dark mode toggle, notification preferences, calendar management, and account settings.
- **Direction:** Simple settings screen accessible from a profile/gear icon. Initial sections: appearance (dark mode), connected accounts (Google Calendar), about/version.
- **Why deferred:** No user-configurable preferences exist yet. Settings screen is a shell without content until other features need it.

## Google Calendar Connect UI (Mobile)

- **Status:** 🪴 Shaped
- **Context:** The API supports Google Calendar OAuth (consent URL, callback, disconnect). But there's no mobile UI to initiate the flow. Calendar events show on Overview only if tokens were set up via API.
- **Direction:** A "Connect Google Calendar" card on the Overview (when not connected) or in Settings. Tap → open browser for OAuth consent → callback → connected. Disconnect option in Settings.
- **Why deferred:** Calendar integration works end-to-end via API. Mobile UI is a UX improvement, not a blocker.

## Notifications

- **Status:** 🌱 Seed
- **Context:** Not implemented. This is the most dangerous feature for the calm philosophy. Must be designed with extreme care.
- **Direction (if ever):**
  - Must be opt-in, never default-on
  - Sparse: at most one per day, probably less
  - Gentle: "Guitar has been quiet — ready when you are" not "You haven't practiced guitar in 5 days!"
  - Dismissable and configurable per-activity
  - Consider "quiet hours" and "quiet days" settings
- **Why deferred:** High risk of violating the calm test. Needs dedicated design thinking. The app should prove its value without notifications first.
- **Calm test concerns:** Any notification system risks becoming "the app that nags me." Must be opt-in at every level.

## Offline Support

- **Status:** ⏸️ Parked
- **Context:** Architecture supports offline-first (TanStack Query caching, optimistic updates), but true offline mode (queue + sync) is not implemented.
- **Direction:** Queue mutations when offline, sync when connection returns. Show clear but non-alarming offline indicator.
- **Why deferred:** Requires significant infrastructure work. Current optimistic updates handle brief connectivity gaps well enough for MVP.

## Data Export

- **Status:** 🌱 Seed
- **Context:** No way to get data out of the app. Important for user trust and ownership.
- **Direction:** Export all activities, objectives, and touchpoints as JSON or CSV. Available in Settings.
- **Why deferred:** Low urgency for a personal app, but philosophically important. Users should own their data.

## Category Management UI

- **Status:** 🌱 Seed
- **Context:** Categories exist as free-text fields on activities. No predefined list, no management UI, no color coding.
- **Direction:** Could range from simple (autocomplete from existing categories) to rich (predefined categories with colors/icons). Start with autocomplete in the Edit Activity flow.
- **Why deferred:** Free-text categories work for now. Management UI is useful only when category count is high enough to need organization.

## Activity Reordering / Custom Sort

- **Status:** 🌱 Seed
- **Context:** Activities are sorted by last touched time. No manual reordering.
- **Direction:** Drag-to-reorder on Overview and Shelf. Requires a `sortOrder` field on activities.
- **Why deferred:** Auto-sort by recency is a reasonable default. Manual ordering adds complexity and a new data field.

## Agent / AI Integration

- **Status:** 🌱 Seed
- **Context:** The API is designed for agent access (`source: "agent"` touchpoint type exists). No agent client is built.
- **Direction:** An AI assistant that can read your activity state and suggest next actions, write touchpoint notes, or help with weekly reflections. Could be a chat interface or a proactive card on Overview.
- **Why deferred:** Requires the core app experience to be solid first. The API is ready; the question is what the agent experience should feel like.
