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
  - Option B: Guided first thread — on first launch (zero threads), embed a creation form directly in the overview: "What's something you've been working on?" User types a name, taps go, and now the app makes sense.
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

- **Status:** ✅ Promoted (shipped Phase 13)
- **Context:** Google Sign-In via Supabase Auth is live. Users authenticate with their Google account; each user's data is fully isolated. The dev-only auth bypass is still available in `__DEV__` mode. Email OTP fallback also shipped as a secondary method (see Auth Hardening below for production hardening work remaining).

## Life Areas as Backend Entity

- **Status:** ✅ Promoted (shipped Phase 12 + Phase 18)
- **Context:** `life_areas` table with id, user_id, name, color, sort_order is live. Threads reference `life_area_id`. Name and color are editable per area (color picker with 10-color palette + custom hex, collision and contrast warnings). Life Area Detail screen shows hero zone, recent touchpoints, activity circle viz, and threads by state.

## Search & Filter Threads

- **Status:** 🪴 Shaped (partially addressed — All Threads screen is built)
- **Context:** The All Threads screen (Phase 20) has state filter chips (default: Active) and life area grouping. Full text search is not included.
- **Direction:** Add text search to the All Threads screen. Simple client-side name filtering is sufficient for personal use scale.
- **Why deferred:** State filter chips cover the primary discovery needs. Text search is a refinement.

## Dark Mode

- **Status:** 🪴 Shaped
- **Context:** Color tokens for dark mode already exist in code but are not wired to any UI. Phase 8 introduces a design language refresh which could prepare dark-mode-ready token structure.
- **Direction:** Wire dark mode tokens to system preference (auto) with an optional manual toggle in Settings (Settings screen now exists — Integrations, Development, Account, About sections).
- **Why deferred:** Cosmetic, not functional. Low priority until core experience is fully stable.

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
  - Dismissable and configurable per-thread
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
- **Direction:** Export all threads, objectives, and touchpoints as JSON or CSV. Available in Settings.
- **Why deferred:** Low urgency for a personal app, but philosophically important. Users should own their data.

## Life Area Management UI

- **Status:** 🌱 Seed (name + color editing is built; delete, merge, reorder are not)
- **Context:** Life areas now have a full detail screen with a gear icon that opens an edit sheet for name and color (10-color palette + custom hex, collision warnings). No delete, merge, or reorder UI exists.
- **Direction:** If needed: area deletion with thread reassignment, manual reorder, merge flow.
- **Why deferred:** Name and color editing covers the primary needs. Delete/merge/reorder add complexity and should wait until users feel the pain.

## Thread Reordering / Custom Sort

- **Status:** 🌱 Seed
- **Context:** Threads are sorted by last touched time. No manual reordering. Life area grouping provides structural organization, reducing the need for manual sort.
- **Direction:** Drag-to-reorder within life area groups. Requires a `sortOrder` field on threads.
- **Why deferred:** Auto-sort by recency + life area grouping is a reasonable default. Manual ordering adds complexity and a new data field.

## Agent / AI Integration

- **Status:** 🌱 Seed
- **Context:** The API is designed for agent access (`source: "agent"` touchpoint type exists). No agent client is built.
- **Direction:** An AI assistant that can read your thread state and suggest next actions, write touchpoint notes, or help with weekly reflections. Could be a chat interface or a proactive card on Overview. With life areas, the agent could reason about life balance.
- **Why deferred:** Requires the core app experience to be solid first. The API is ready; the question is what the agent experience should feel like.

## Per-Thread MVAs (Minimum Viable Actions)

- **Status:** 🪴 Shaped
- **Context:** The original PRD envisioned `mva[]` on each Thread — user-defined small re-entry actions specific to each thread. The current UI has Quick Touch (one tap, current time) as a universal affordance. MVA as a concept — per-thread customizable actions — is not implemented.
- **Direction:**
  - New `mva` entity or embedded array: `{ label: string }` per thread (e.g., Guitar → "Play one song", "Practice scales for 5 min", "Just tune it")
  - Management UI on Thread Detail: simple add/remove list
  - When a thread goes quiet, the "What's Next?" chip shows the thread's specific actions instead of a generic quick-touch
  - Completing an MVA creates a touchpoint with `source: "mva"` and the MVA label as the note
  - If no MVAs are defined, fall back to current generic Quick Touch
- **Why deferred:** Quick Touch + Log Touch validate the touchpoint interaction. Per-thread MVAs are the next evolution — new data concept, API work, and management UI. Worth doing once the core experience settles.
- **Open questions:**
  - New DB table (`thread_mvas`) vs. JSON array field on thread?
  - Should MVAs be reorderable?
  - Should completing an MVA auto-set the note, or let the user edit before saving?

## Thread Type Awareness (Ongoing vs. Completable)

- **Status:** 🌱 Seed
- **Context:** "Mark as complete" doesn't make sense for ongoing hobbies (Guitar, Singing). Currently, state transitions (complete, archive) are accessible via the thread's admin menu (⋯). A deeper solution would let users mark a thread as "ongoing" vs. "completable" at creation.
- **Direction:** An optional `threadType` field: `ongoing` (no complete action) vs. `completable` (complete action available). Could also affect how the thread is described in reflections.
- **Why deferred:** Admin menu placement deprioritizes lifecycle actions for ongoing threads. Formalizing types adds data model complexity and needs more design thinking.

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
