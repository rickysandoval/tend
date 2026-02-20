# Product Roadmap — Future Features

> Ideas and directions we've discussed but intentionally deferred. Not commitments — just seeds so we don't lose them. Revisit periodically and promote to `TASKS.md` when the time is right.

## Legend

- 🌱 **Seed** — Raw idea, needs more thinking
- 🪴 **Shaped** — Direction is clear, ready to be scoped into tasks when prioritized
- ⏸️ **Parked** — Intentionally deferred (timing, complexity, or dependency reasons)
- ✅ **Promoted** — Moved into a phase and being built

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
- **Context:** Phase 7 built Tier 1 (passive "This Week" card) and Tier 2 ("What's Next?" suggestions). Phase 8 evolves them to life-area-level language. Tier 3 goes deeper into journaling.
- **Direction:** End-of-week optional prompt to write a brief free-text reflection ("How did this week feel?"). Stored as a special touchpoint type or a new `reflection` entity. Could surface in a timeline view later.
- **Why deferred:** Introduces a new data concept and UI surface. Tier 1+2 should validate whether users engage with weekly rhythm features before investing in journaling.
- **Open questions:**
  - New entity vs. special touchpoint type?
  - When/how to prompt? Time-based? Manual?
  - Should reflections be tied to specific activities or be global?
  - With life areas: should reflections be per-area?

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

## Life Areas as Backend Entity

- **Status:** 🌱 Seed
- **Context:** Phase 8 introduces life areas as a client-side concept using the existing `category` string field. If the concept proves valuable, life areas could become a first-class backend entity with user-defined colors, ordering, and metadata.
- **Direction:** A `life_areas` table with: id, user_id, name, color, sort_order. Activities would reference `life_area_id` instead of free-text `category`. Enables area-level features: balance views, area goals, area-level reflection.
- **Why deferred:** Validate the client-side grouping concept in Phase 8 first. If users naturally use categories as life areas, promote to a backend entity. If not, reconsider.
- **Prerequisites:**
  - Phase 8 validates that life area grouping is useful
  - Migration strategy for existing category strings → life area entities

## Search & Filter Activities

- **Status:** 🪴 Shaped (partially addressed by Phase 8)
- **Context:** Phase 8 adds an "All Activities" screen with state filtering and life area grouping. Full text search is not included.
- **Direction:** Add text search to the "All Activities" screen. Simple client-side name filtering is sufficient for personal use scale.
- **Why deferred:** State filtering + life area grouping in Phase 8 covers the primary discovery needs. Text search is a refinement.

## Dark Mode

- **Status:** 🪴 Shaped
- **Context:** Color tokens for dark mode already exist in code but are not wired to any UI. Phase 8 introduces a design language refresh which could prepare dark-mode-ready token structure.
- **Direction:** Wire dark mode tokens to system preference (auto) with an optional manual toggle in Settings.
- **Why deferred:** Cosmetic, not functional. Could pair naturally with Phase 8's design refresh but adds scope.
- **Prerequisites:** Settings screen (doesn't exist yet)

## Settings / Preferences Screen

- **Status:** 🌱 Seed (partially addressed — Settings screen exists with Integrations, Development, Account, About)
- **Context:** Settings screen exists. May be extended for dark mode, notification preferences, and account settings.
- **Direction:** Additional sections as needed (e.g. appearance, connected accounts for any future integrations). Calendar is not in current plan (see Google Calendar below).
- **Why deferred:** Current Settings covers Fitbit and Viz tuning; more preferences when we need them.

## Google Calendar and calendar-dependent features (maybe, flesh out later)

- **Status:** ⏸️ Parked — not in current product plan
- **Context:** Calendar is no longer planned for the main product. The API supports Google Calendar OAuth (consent URL, callback, disconnect, events). Upcoming events on Overview and any "upcoming week" flows depend on calendar. These are all deferred.
- **Direction (if we revisit):**
  - **Connect UI:** A "Connect Google Calendar" card in Settings or on Overview when not connected. Tap → OAuth consent → callback → connected. Disconnect in Settings.
  - **Overview:** Seven-day upcoming events (titles/times, optionally density). Silently hidden when not connected.
  - **Dependencies:** Google OAuth credentials on API server; mobile UI for connect flow.
- **Why deferred:** Not a current priority. API and DB (e.g. `google_calendar_tokens`) may remain in the codebase but are not actively developed. Flesh out and promote to a phase when/if we want calendar in the product.

## Notifications

- **Status:** 🌱 Seed
- **Context:** Not implemented. This is the most dangerous feature for the calm philosophy. Must be designed with extreme care.
- **Direction (if ever):**
  - Must be opt-in, never default-on
  - Sparse: at most one per day, probably less
  - Gentle: "Guitar has been quiet — ready when you are" not "You haven't practiced guitar in 5 days!"
  - Dismissable and configurable per-activity
  - Consider "quiet hours" and "quiet days" settings
  - With life areas: could be per-area opt-in ("Nudge me about Music")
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

## Life Area Management UI

- **Status:** 🌱 Seed
- **Context:** Phase 8 introduces life areas via the existing category field with automatic color assignment. There's no dedicated UI for managing areas (rename, merge, recolor, reorder).
- **Direction:** Could range from simple (rename area → renames all activity categories) to rich (dedicated area settings with custom colors and ordering). Start with inline rename.
- **Why deferred:** Automatic management via category strings works for now. Management UI matters when users have many areas or want to customize colors.

## Activity Reordering / Custom Sort

- **Status:** 🌱 Seed
- **Context:** Activities are sorted by last touched time. No manual reordering. Phase 8 introduces life area grouping which provides structural organization, reducing the need for manual sort.
- **Direction:** Drag-to-reorder within life area groups. Requires a `sortOrder` field on activities.
- **Why deferred:** Auto-sort by recency + life area grouping is a reasonable default. Manual ordering adds complexity and a new data field.

## Agent / AI Integration

- **Status:** 🌱 Seed
- **Context:** The API is designed for agent access (`source: "agent"` touchpoint type exists). No agent client is built.
- **Direction:** An AI assistant that can read your activity state and suggest next actions, write touchpoint notes, or help with weekly reflections. Could be a chat interface or a proactive card on Overview. With life areas, the agent could reason about life balance.
- **Why deferred:** Requires the core app experience to be solid first. The API is ready; the question is what the agent experience should feel like.

## Per-Activity MVAs (Minimum Viable Actions)

- **Status:** 🪴 Shaped
- **Context:** The original PRD envisioned `mva[]` on each Activity — user-defined small re-entry actions specific to each activity. The current UI has a generic *quiet-activity prompt* (QuietActivityPromptCard) for gently inactive activities with a quick-touch affordance. MVA as a concept — per-activity customizable actions — is not implemented. The generic prompt works, but it misses the core insight: lowering activation energy by pre-defining what "easy" looks like for each activity.
- **Direction:**
  - New `mva` entity or embedded array: `{ label: string }` per activity (e.g., Guitar → "Play one song", "Practice scales for 5 min", "Just tune it")
  - Management UI on Activity Detail: simple add/remove list in the depth zone
  - When an activity goes quiet, the prompt shows the activity's specific actions instead of generic Quick Touch
  - Completing an MVA creates a touchpoint with `source: "mva"` and the MVA label as the note
  - If no MVAs are defined for an activity, fall back to current generic Quick Touch behavior
- **Why deferred:** The generic quiet-activity prompt validates the interaction pattern. Per-activity MVAs are the next evolution — they need a new data concept (either a new entity or an embedded field), API work, and a management UI. Worth doing once the life area + visual identity work settles.
- **Open questions:**
  - New DB table (`activity_mvas`) vs. JSON array field on activity?
  - Should MVAs be reorderable?
  - Should completing an MVA auto-set the note, or let the user edit before saving?

## Activity Type Awareness (Hobby vs. Project)

- **Status:** 🌱 Seed
- **Context:** User feedback: "Mark as complete" doesn't make sense for ongoing hobbies (Guitar, Singing). Phase 8 addresses this by moving lifecycle actions behind the menu (deprioritized). A deeper solution would let users mark activities as "ongoing" vs. "completable."
- **Direction:** An optional `activityType` field: `ongoing` (no complete action) vs. `completable` (complete action available). Could also affect how the activity is described in reflections.
- **Why deferred:** Moving actions behind the menu in Phase 8 solves the immediate UX problem. Formalizing activity types adds data model complexity and needs more design thinking.

## Auth Hardening: Email OTP Fallback → Production-Ready

- **Status:** 🪴 Shaped
- **Context:** A temporary Email OTP fallback was added to unblock sign-in when Google OAuth setup is unavailable. It works for development/beta continuity, but it is not yet production-grade authentication UX/ops.
- **Direction:**
  - Deliverability foundation:
    - Configure dedicated SMTP/domain with SPF, DKIM, and DMARC.
    - Use branded sender identity and monitor bounce/reputation.
  - Abuse and reliability controls:
    - Add resend cooldown and request throttling.
    - Add anti-automation controls (rate limits/CAPTCHA where needed).
    - Improve anti-enumeration behavior and audit logging.
  - UX hardening:
    - Add explicit code-expiry and resend timers.
    - Better error/recovery copy for expired, invalid, or delayed codes.
    - Recovery flows across app restarts and poor connectivity.
  - Identity model:
    - Define account linking strategy (Google + Email OTP) to avoid duplicate user identities.
    - Add migration plan for users who start on OTP and later connect Google.
  - Quality gates:
    - Add auth flow tests for OTP send/verify/resend/expiry/error paths.
    - Add rollout checklist for staged enablement and fallback behavior.
- **Why deferred:** Current OTP flow is sufficient as a short-term unblock. Production hardening is meaningful scope across auth config, UX, and operational controls and should be scheduled as a dedicated phase slice.
- **Open questions:**
  - Keep OTP as a permanent secondary sign-in method or temporary fallback only?
  - Require email verification before first data write, or allow immediate use after OTP?
  - Should linking happen silently (same email) or through explicit "link account" UX?
