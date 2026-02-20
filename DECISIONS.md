# Architecture Decisions Log

Use this file to capture architecture-affecting decisions that may impact implementation, operations, or future migration paths.

## ADR-0001: Monorepo Layout

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use a monorepo with:
    - `apps/mobile`
    - `apps/api`
    - `packages/domain`
    - `packages/contracts`
    - optional `packages/ui`
- Rationale:
  - Enables shared domain/contracts and cleaner multi-agent boundaries.
  - Reduces drift between frontend and backend models.
- Consequences:
  - Requires clear package ownership and dependency discipline.

## ADR-0002: Backend Platform Direction

- Status: Accepted (MVP default)
- Date: 2026-02-10
- Decision:
  - Use Supabase for Postgres/Auth and a Node API service for orchestration.
- Rationale:
  - Low operational overhead and fast setup.
  - Keeps domain logic portable outside vendor-specific policies.
- Consequences:
  - Must avoid placing core invariants exclusively in vendor-specific features.

## ADR-0003: API Contract Strategy

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use REST with OpenAPI as a first-class artifact.
  - Require contract updates alongside endpoint behavior changes.
- Rationale:
  - Improves reliability for UI, automation, and future AI/agent integrations.
- Consequences:
  - Adds discipline overhead but lowers integration and refactor risk.

## ADR-0004: Domain Package Tooling

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Implement `packages/domain` in TypeScript from the start.
  - Use Vitest for domain unit tests.
- Rationale:
  - Strong typing early reduces model/invariant drift as API and UI layers are added.
  - Vitest integrates cleanly with pnpm workspaces and supports fast iteration.
- Consequences:
  - Requires TypeScript and test tooling maintenance in the domain package.

## ADR-0005: OpenAPI Layout for MVP

- Status: Accepted (MVP default)
- Date: 2026-02-10
- Decision:
  - Start with a single-file OpenAPI document at `packages/contracts/openapi.yaml`.
- Rationale:
  - Speeds up early iteration while endpoint surface is still small.
  - Keeps contract review and validation simple during Phase 1.
- Consequences:
  - Spec may be split into modular files later as resource surface area grows.

## ADR-0006: Supabase Provisioning and Migration Location

- Status: Accepted (MVP default)
- Date: 2026-02-10
- Decision:
  - Use local-first Supabase provisioning with CLI during early phase development.
  - Store Supabase migration assets under `apps/api/supabase`.
- Rationale:
  - Keeps backend persistence concerns close to API ownership boundaries.
  - Enables deterministic local resets and migration validation before cloud linking.
- Consequences:
  - Remote project link/setup is deferred and must be added before cloud deployment.

## ADR-0007: API Framework and Auth Strategy

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use Fastify as the Node API framework.
  - Validate Supabase JWTs directly in middleware (HS256, shared secret).
- Rationale:
  - Fastify has strong TypeScript support and built-in schema validation, pairing well with OpenAPI-first design.
  - Direct JWT validation is simpler and faster than proxying through Supabase Auth on every request.
- Consequences:
  - JWT secret must be kept in sync between Supabase and API config.
  - If Supabase auth signing changes (e.g., RS256), middleware must be updated accordingly.

## ADR-0008: Supabase Service Role Key for API DB Access

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use the Supabase service role key in the API server to bypass RLS for database access.
  - User-scoping is enforced explicitly in route handler queries (filtering by `user_id`).
- Rationale:
  - The API already validates JWTs and extracts user identity in middleware.
  - Using service role avoids creating per-request Supabase clients with user tokens.
  - Keeps DB access simple and testable with a single shared client.
- Consequences:
  - Route handlers MUST always filter by `user_id` — RLS is not a safety net.
  - Service role key must never be exposed to client-side code.

## ADR-0009: Touchpoint Append-Only Enforcement — Edits and Deletes Now Allowed

- Status: Amended (was: Accepted)
- Date: 2026-02-17 (amendment: allow DELETE); 2026-02-11 (original: 2026-02-10)
- Decision:
  - Touchpoint UPDATE (PATCH) is allowed for `note` and `timestamp` fields only. `source`, `activityId`, and `objectiveId` (when present) are immutable post-creation.
  - **Touchpoint DELETE is now allowed.** A migration drops the DB trigger that blocked deletes. Rationale: users need to remove accidental touchpoints; objective un-complete must remove the auto-created completion touchpoint.
  - When a touchpoint is deleted, the API recomputes the parent activity's `last_touched_at` (max of remaining touchpoints, or null if none).
  - The DB trigger (`prevent_touchpoint_mutation`) was updated in 2026-02-11 to only block UPDATEs on immutable columns; a later migration removes the delete trigger entirely.
- Rationale (delete amendment):
  - Accidental touchpoints should be removable. Objective-completion touchpoints are tied to objective status; un-completing must remove that touchpoint. Append-only was relaxed to support these cases.
- Consequences:
  - The PATCH endpoint exists at `/touchpoints/{touchpointId}` accepting `{ timestamp?, note? }`.
  - The DELETE endpoint returns 204 on success; activity `last_touched_at` is recomputed after delete.
  - Optimistic updates with rollback are implemented in the mobile client; delete mutation and UI added in Phase 16.

## ADR-0010: pnpm Hoisted Linker for React Native Compatibility

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use `node-linker=hoisted` in the root `.npmrc` for the entire monorepo.
- Rationale:
  - Expo/React Native and Metro bundler expect a flat `node_modules` structure.
  - pnpm's default symlinked mode causes resolution failures for many React Native packages.
  - This is the standard recommended configuration for pnpm + React Native monorepos.
- Consequences:
  - All workspace packages use hoisted `node_modules` (flat, npm-style).
  - The lockfile was regenerated after this change.
  - No impact on API or domain packages (both verified passing after the switch).

## ADR-0011: Expo Router (File-Based) for Mobile Navigation

- Status: Accepted
- Date: 2026-02-10
- Decision:
  - Use `expo-router` (file-based routing built on React Navigation) for the mobile app.
  - Tab navigator for Overview and Shelf/Ideas screens.
  - Stack navigator for Activity Detail (dynamic route `activity/[id]`).
- Rationale:
  - expo-router is the official Expo recommendation for new projects.
  - File-based routing provides clear, convention-driven navigation structure.
  - Supports typed routes via `experiments.typedRoutes` for type safety.
- Consequences:
  - Navigation structure is determined by the `app/` directory layout.
  - Adding new screens is a matter of creating new files in the appropriate directory.

## ADR-0012: Google Calendar Integration via Direct OAuth2

- Status: Accepted
- Date: 2026-02-11
- Decision:
  - Implement Google Calendar integration as a separate OAuth2 flow decoupled from Supabase auth.
  - Use raw `fetch` to Google's OAuth2 and Calendar REST endpoints (no `googleapis` SDK).
  - Store per-user tokens (access + refresh) in a `google_calendar_tokens` table.
  - All calendar features degrade gracefully when Google credentials are not configured (503 for consent, empty events).
- Rationale:
  - Keeps calendar authorization separate from identity auth — users can connect/disconnect calendar independently.
  - Avoids heavyweight `googleapis` dependency; raw fetch is lighter and more portable.
  - Graceful degradation means the app remains fully functional without calendar credentials.
  - Per-user token storage supports token refresh and revocation.
- Consequences:
  - Google Cloud project credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) must be provided via environment variables.
  - Token refresh is handled automatically but depends on refresh token availability.
  - Calendar features are fully optional — the app works without them.

## ADR-0013: Local Database Durability Workflow (Forward Migrations + Rich Seed)

- Status: Accepted
- Date: 2026-02-11
- Context:
  - Local feature development has relied on destructive resets to apply schema changes.
  - Reset-first workflows repeatedly wipe lived-in data and make temporal UX validation difficult.
  - Key behaviors (for example, weekly inactivity nudges and reflection messaging) depend on data aging over time.
- Decision:
  - Default local schema evolution to forward-only migration application (`supabase migration up`) instead of routine `db:reset`.
  - Keep `db:reset` available as a recovery tool, not the standard daily workflow.
  - Maintain a rich local seed dataset with realistic state distribution and time-shifted records for temporal UX testing.
  - Update runbook and workflow docs so the default and fallback paths are explicit.
- Alternatives considered:
  - Continue reset-first workflow: rejected due to repeated data loss and poor temporal feature evaluation.
  - Add local export/import backup tooling: rejected due to schema-drift fragility and maintenance overhead.
- Consequences:
  - Local data persists across most schema changes, enabling lived-in product evaluation.
  - Migration authoring requires stronger discipline (additive changes, staged backfills, fewer destructive rewrites).
  - Seed data quality becomes part of developer workflow and must be maintained as schema evolves.

## ADR-0014: Life Areas as First-Class Backend Entity

- Status: Accepted
- Date: 2026-02-11
- Context:
  - Life area grouping is currently derived client-side from `activity.category` (a free-text nullable string).
  - This works for display but prevents: stable IDs for navigation/linking, server-side filtering by area, stored metadata (color, sort order), and a Life Area dashboard screen.
  - Users can currently type any string as a category during activity creation; this UX must be preserved.
- Decision:
  - Introduce a `public.life_areas` table as a per-user entity with stable identity and metadata:
    - `id uuid pk default gen_random_uuid()`
    - `user_id uuid not null references auth.users(id) on delete cascade`
    - `name text not null` (trimmed, non-empty via check constraint)
    - `color text` (palette key; optional, stores the assigned color for stable rendering)
    - `sort_order integer` (optional; for future manual reordering)
    - `created_at timestamptz`, `updated_at timestamptz` (standard timestamps)
  - Add unique index on `(user_id, lower(trim(name)))` for case-insensitive per-user name uniqueness.
  - Add `activities.life_area_id uuid null references public.life_areas(id) on delete set null` as the canonical area assignment.
  - Add index on `activities(user_id, life_area_id)` for efficient filtered queries.
  - Backfill migration: for each user, create a `life_areas` row per distinct non-empty `activity.category`, assign a deterministic color from the palette, and set `life_area_id` on matching activity rows.
  - Keep `activities.category` temporarily as a deprecated compatibility field; do NOT drop it in this phase.
  - API: `POST /life-areas` is idempotent by name — if a matching area exists (case-insensitive, trimmed), return it instead of creating a duplicate. This supports the implicit create-during-activity-creation UX.
  - Mobile: transition from category-string grouping to `lifeAreaId`-based grouping with fetched `life_areas` metadata. Fallback: `lifeAreaId == null` → "Other"; missing life area → safe placeholder with fallback color.
- Alternatives considered:
  - Keep life areas as client-side derivation only: rejected because it prevents stable IDs, server-side filtering, stored metadata, and a proper dashboard screen.
  - Drop `category` column immediately: rejected — violates additive migration guardrails and risks breaking clients during transition.
  - Use `category` as FK name directly (no separate table): rejected — free-text strings are poor join keys, case-sensitive, and don't support metadata.
- Consequences:
  - All layers (domain, contracts, DB, API, mobile) require updates — executed as a vertical slice across P12-T02 through P12-T07.
  - Post Phase 19 cleanup: `category` removed from domain types, OpenAPI, and API (no longer accepted or returned). DB column `threads.category` retained for optional future DROP migration.
  - Mobile color rendering should prefer `life_areas.color` (stored); fall back to deterministic hashing only when color is null.
  - Name uniqueness is enforced at DB level — API must handle the unique constraint violation gracefully (return existing area on conflict).

## ADR-0015: Production Auth via Google Sign-In (Supabase Auth)

- Status: Accepted
- Date: 2026-02-11
- Context:
  - The app needs authentication before going live on a real device. Without it, all API calls from a production build return 401.
  - Currently, a dev-only `POST /dev/auth` endpoint returns test JWTs. This is disabled when `NODE_ENV=production`.
  - The API auth middleware already validates Supabase-issued JWTs (HS256). Any valid Supabase JWT works — the middleware doesn't care how the user authenticated.
  - The app already has a Google Cloud project for Calendar integration (separate OAuth flow, separate scopes).
- Decision:
  - Use Supabase Auth with Google as the identity provider for user sign-in.
  - Mobile app uses `@supabase/supabase-js` with `expo-secure-store` for session persistence.
  - Sign-in flow: Google Sign-In (browser-based via `expo-auth-session`) → Google ID token → `supabase.auth.signInWithIdToken()` → Supabase session JWT.
  - The Supabase session JWT is sent as `Authorization: Bearer <token>` on all API requests — same as today's dev tokens.
  - API auth middleware requires zero changes (already validates Supabase JWTs).
  - Dev auth (`useDevAuth` + `POST /dev/auth`) continues to work in `__DEV__` mode for local development.
  - Deep linking scheme (`tend://`) configured for OAuth callback redirect.
- Alternatives considered:
  - Email + password via Supabase Auth: Simpler setup, but weaker security posture (passwords in our trust boundary). Google handles credential storage, 2FA, brute-force protection. Rejected for security reasons.
  - Custom auth (self-hosted): Rejected — unnecessary complexity for a personal app. Supabase Auth is already in the stack.
  - Firebase Auth: Rejected — adds a new vendor dependency when Supabase Auth is already available.
- Consequences:
  - Google OAuth consent screen must be configured in Google Cloud Console (can be "Testing" mode for personal use + up to 100 test users).
  - Supabase dashboard must have Google provider enabled with the OAuth client ID/secret.
  - Two separate Google OAuth flows coexist: identity (Supabase Auth, `openid profile email` scopes) and calendar access (direct OAuth, `calendar.events.readonly` scope). They use the same Google Cloud project but are independent flows.
  - Mobile app adds dependencies: `@supabase/supabase-js`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`.
  - A login screen is added to the mobile app. The app gates on auth state: no session → login screen; valid session → main app.
  - When friends test, they sign in with their own Google account. Multi-user data isolation already works (all queries are user-scoped).

## ADR-0016: Fitbit Integration — OAuth, Token Storage, Sync, and Dedup Strategy

- Status: Accepted
- Date: 2026-02-12
- Context:
  - Users who exercise regularly are manually logging workout touchpoints. Fitbit already tracks this data.
  - The app has an established pattern for third-party OAuth (Google Calendar, ADR-0012) that should be reused.
  - The touchpoints table uses a Postgres enum (`touchpoint_source`) for the `source` column. Adding a new source requires an ALTER TYPE migration.
  - Touchpoints are append-only for existence (ADR-0009) but allow edits to `note` and `timestamp`.
- Decision:
  - **OAuth pattern**: Mirror the Google Calendar integration architecture (ADR-0012). Use raw `fetch` to Fitbit's OAuth2 and API endpoints (no Fitbit SDK). Separate service module (`fitbit.ts`) + route file (`fitbit.ts`). Same endpoint naming convention (`/fitbit/consent-url`, `/fitbit/callback`, `/fitbit/status`, `/fitbit/disconnect`).
  - **Token storage**: Per-user tokens in `fitbit_tokens` table, same structure as `google_calendar_tokens`. Plaintext storage (consistent with existing Calendar tokens). RLS enabled for defense in depth. Token refresh handled transparently before API calls.
  - **Redirect flow**: Mobile app captures the OAuth redirect via deep link (`tend://fitbit-callback`), extracts the auth code, and sends it to `POST /fitbit/callback`. This matches the existing Calendar pattern where the API endpoint receives the code from the client, not from a browser redirect.
  - **Integration config**: `fitbit_integrations` table with `user_id`, `target_activity_id`, `last_synced_at`. One-to-one mapping: one Fitbit account → one target activity. Multi-activity routing (based on workout type) deferred to future phase.
  - **Deduplication**: Add nullable `external_id text` column to `touchpoints`. Partial unique index on `(activity_id, external_id) WHERE external_id IS NOT NULL`. Fitbit touchpoints get `external_id = fitbit_log_id`. Existing touchpoints (null external_id) are unaffected.
  - **Sync strategy**: Polling on app open (max once per 15 minutes) + manual "Sync now" button. Sync window: `last_synced_at - 1 day` for ongoing syncs (overlap buffer), 7 days for first sync. Silent failures on auto-sync, inline errors on manual sync.
  - **Enum extension**: ALTER TYPE `touchpoint_source` ADD VALUE `'fitbit'` in the same migration that creates the Fitbit tables. This is additive and forward-only.
  - **Domain updates**: `TouchpointSource` union type adds `"fitbit"`. `Touchpoint` interface adds optional `externalId`. Both the domain type and the API route's `validSources` array must be updated.
  - **Config pattern**: `config.fitbit.{clientId, clientSecret, redirectUri}` from env vars, with `isFitbitConfigured()` guard — matching the Google Calendar config pattern.
- Alternatives considered:
  - **Fitbit webhook/subscription API** (push instead of poll): More efficient but adds operational complexity (public webhook endpoint, subscription management, delivery guarantees). Rejected for MVP — polling on app open is simple, reliable, and well within rate limits.
  - **Fitbit SDK (`fitbit-node` or similar)**: Rejected — consistent with ADR-0012's decision to use raw fetch for portability and lighter dependencies.
  - **Encrypted token storage**: Would improve security posture but adds key management complexity. Accepted as known tech debt — both Google Calendar and Fitbit tokens are stored as plaintext. Database access is already restricted (service role key, RLS). Acceptable risk for a personal app with < 10 users.
  - **Separate `external_id` table** (many-to-many touchpoints-to-external-sources): Over-engineered for one integration. A nullable column on touchpoints is simpler and sufficient.
- Consequences:
  - Three separate OAuth flows now coexist: identity (Supabase Auth), calendar (Google direct), fitness (Fitbit direct). Each is independent with its own token storage.
  - The `touchpoint_source` enum now has 4 values. Adding more external sources in the future requires another ALTER TYPE migration.
  - Deduplication is scoped to `(activity_id, external_id)`. If a user changes their target activity, previously-imported workouts on the old activity won't prevent re-import to the new activity. This is acceptable for MVP (infrequent operation, touchpoints are history).
  - Token storage debt applies to both Google and Fitbit tokens. If the app scales beyond personal use, encrypted storage should be prioritized.
  - `externalId` is immutable post-creation on touchpoints (same as `source` and `activityId`). The PATCH endpoint enforces this at the application layer.

## ADR-0017: User-Facing Terminology — "Thread" for the Activity Entity

- Status: Accepted
- Date: 2026-02-15
- Context:
  - The core entity (things you track, touch, and reconnect with) was named "Activity" in the data model and UI. "Activity" carries productivity connotations and phrases like "active activities" are awkward.
  - Product direction is continuity and reconnection, not output. We wanted a term that signals "something I return to over time" without implying obligation.
- Decision:
  - **User-facing copy**: Use "Thread" (singular) and "Threads" (plural) everywhere the user sees the entity name — screen titles, empty states, buttons, labels, accessibility text.
  - **Routes**: Use `/thread/[id]` for detail and `/all-threads` for the full list (replacing `/activity/[id]` and `/all-activities`).
  - **Internal naming (Phase 19):** API, DB, domain, and code now use Thread/threads/threadId. API paths `/threads`, table `threads`, domain types `Thread`/`ThreadState`, hooks (e.g. useThreads, useThreadDetail), components (ThreadCard, CreateThreadSheet, EditThreadSheet). User-facing and internal naming are aligned.
- Alternatives considered:
  - **Strand**: Same continuity metaphor; "Thread" chosen for familiarity.
  - **Keep "Activity" and soften copy only**: Rejected — user chose to adopt the new term.
- Consequences:
  - Single source of truth for the entity name is "Thread" (user-facing and code). Docs and API use "thread" consistently. Fitbit/workout "activity" remains for external API and workout-type wording only.

## ADR-0018: User Input Validation — Bounded Length and Trim

- Status: Accepted
- Date: 2026-02-15
- Context:
  - User-editable string fields (activity name, objective label, touchpoint note, life area name, feedback message, etc.) had no max length or consistent trim. This allowed unbounded payloads and junk data.
  - We do not render user content as HTML; XSS is not in scope for current architecture. SQL injection is already mitigated by parameterized Supabase usage.
- Decision:
  - **Contract**: OpenAPI request schemas define `minLength` / `maxLength` for all user-editable strings (e.g. activity name 1–500, touchpoint note 0–2000, feedback message 1–5000).
  - **Domain**: `packages/domain` provides a single `validation` module with `LIMITS` constants and pure validators (e.g. `validateActivityName`, `validateTouchpointNote`) that trim and enforce length. Return `{ ok: true, value }` or `{ ok: false, error }`.
  - **API**: All routes that accept these fields call the domain validators before insert/update and return 400 with the validator error message when validation fails.
- Alternatives considered:
  - **HTML sanitization**: Deferred; we only render in React/RN Text, so no script-injection vector. Revisit if we add rich text or HTML-rendering contexts.
  - **Validation only in API**: Rejected; domain is the single source of truth for limits and rules, testable and reusable.
- Consequences:
  - Limits are documented in both OpenAPI and domain; API must stay in sync. Adding a new user-editable string requires contract + domain + route updates.
  - Mobile can optionally use the same validators for client-side UX (e.g. character count) by depending on `@tldr/domain`.

## ADR-0020: Objective-Completion Touchpoint (Auto-Log + Tie)

- Status: Accepted
- Date: 2026-02-17
- Context:
  - Marking an objective complete should automatically log a touchpoint so the activity timeline reflects the moment. If the user un-marks the objective as complete, that touchpoint must be removed. We need a stable link between the objective and its completion touchpoint.
  - When an objective is deleted, product decision (Option A): keep the touchpoint so the activity timeline still shows "touched" at that time; only clear the link to the objective.
- Decision:
  - Add optional `objective_id` to touchpoints: `uuid null references public.objectives(id) on delete set null`. When an objective is deleted, its completion touchpoint remains with `objective_id` set to null.
  - Add touchpoint source `"objective"` for auto-created completion touchpoints. Domain and API accept `source: "objective"` and optional `objectiveId` on create.
  - When an objective's status transitions to `completed`, the API creates one touchpoint: same activity, source `"objective"`, `objective_id` set, timestamp = objective's `completed_at`. Activity `last_touched_at` updated per existing rule.
  - When an objective transitions from `completed` to `open`, the API finds the touchpoint by `objective_id` (and activity/user), deletes it, and recomputes activity `last_touched_at`. At most one such touchpoint per objective (the one created on complete).
- Consequences:
  - Touchpoints table gains `objective_id` and enum gains `objective`. Contract and domain types updated.
  - Objectives PATCH handler orchestrates touchpoint create/delete; shared helper recommended for recomputing `last_touched_at` after any touchpoint delete.

## ADR-0019: Life Area Visualization — Roll Our Own Layout + react-native-svg

- Status: Accepted
- Date: 2026-02-15
- Context:
  - The Life Area Visualization spec requires non-overlapping, size-weighted shapes (one per life area) that pack into a bounded, centered region. We need a layout algorithm and a rendering approach that work in React Native (Android/iOS/Web).
- Decision:
  - **Layout:** Implement circle packing ourselves in the mobile app (e.g. `apps/mobile/lib/circle-packing.ts`). Pure function: input radii (or weights → radii), output centered `{ x, y, r }[]` with no overlap and bounded footprint. No d3 or heavy chart library.
  - **Rendering:** Use **react-native-svg** to draw circles (and later, if needed, organic blob paths). No chart library (Victory, etc.); they target bar/line/pie, not custom packed compositions.
  - **Data:** Weights derived client-side from existing Overview data (life area groups + `lastTouchedAt`); no new API for v1.
- Alternatives considered:
  - **Chart library (Victory, react-native-chart-kit):** Rejected — built for standard chart types, not custom packed blobs.
  - **d3-force / d3-hierarchy:** Rejected for v1 — DOM-centric, heavy; we only need position computation, which we can do with a small pure function.
  - **Small circle-packing npm package:** Acceptable later if we want to swap; we still own weight→radius and centering. For v1 we keep control and avoid extra deps.
- Consequences:
  - One new dependency: react-native-svg (standard in RN ecosystem, works on all targets).
  - Layout logic is testable in isolation. Organic blobs can be added later by replacing circle drawing with SVG paths while reusing the same layout positions if desired.

## ADR-0020: Catching Mobile-Only Issues Before Release

- Status: Accepted
- Date: 2026-02-19
- Context:
  - CI runs typecheck and unit/integration tests only (no native runtime). Android-only bugs (e.g. native prop type mismatches in react-native-screens 4.17+) can ship and crash the app on device. We need a repeatable way to catch these before release.
- Decision:
  - **Pre-release gate:** Before any mobile release, run an Android build and smoke-test the app. At minimum: `cd apps/mobile && eas build --platform android --profile preview`, then install the APK on a device or emulator and open the main screens. This exercises the native stack and catches runtime crashes that unit tests do not.
  - **Native dependency pins:** When we pin a native dependency for stability (e.g. react-native-screens 4.16.0 due to Android boolean-prop bug in 4.17+), document the pin and reason in DECISIONS.md and in a short comment in package.json. On upgrade, re-run the Android build and smoke test.
  - **Optional CI:** A CI job that runs `eas build --platform android --profile preview --non-interactive` when `apps/mobile/**` or root `package.json`/lockfile change can catch regressions on PR/main. Requires `EXPO_TOKEN` secret and consumes EAS build minutes; enable if the team wants automated native validation.
- Consequences:
  - Release checklist and RUNBOOK explicitly include "build and test Android" for mobile changes. Pinned native deps are audited on upgrade.
  - react-native-screens is pinned to 4.16.0 until upstream fixes the String→Boolean Android regression (see react-native-screens#3470 / react-navigation#12847).
