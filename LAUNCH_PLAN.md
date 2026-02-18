# Launch Plan — Tend Android APK (Personal Use)

> Created: 2026-02-11
> Status: Planning (pending human review)
> Goal: Get the app running on a real Android phone with real data, secured by Google Sign-In.

---

## Executive Summary

The app is feature-complete for personal use (Phases 1–12 done). The only feature work needed is **authentication** (Google Sign-In). Everything else is infrastructure setup: a hosted Supabase project, a hosted API server, and an Expo build that produces an installable APK.

This document covers what needs to happen, who does each part (human vs engineering agent), and how releases work going forward — including DB migrations.

---

## What Exists Today

| Layer | Local Dev | Production-Ready? |
|-------|-----------|-------------------|
| **API auth middleware** | Validates Supabase JWTs (HS256). Works. | Yes — no changes needed. |
| **API `/dev/auth`** | Returns test tokens for local dev. | Auto-disables when `NODE_ENV=production`. Safe. |
| **Mobile auth** | `useDevAuth` hook gets dev token on mount. | No — in production it does nothing. All API calls 401. |
| **Mobile login UI** | None. | **Needs to be built.** |
| **Token persistence** | In-memory only (`_authToken` module var). | **Needs SecureStore or equivalent.** |
| **Supabase project** | Local only (`supabase start`). | **Needs hosted project.** |
| **API hosting** | `localhost:3001` via `tsx watch`. | **Needs Railway/Render.** |
| **Mobile build** | Expo dev server only. | **Needs EAS Build config.** |
| **API URL in mobile** | Hardcoded `http://localhost:3001`. | **Needs production URL injection.** |

---

## Architecture: How Auth Will Work

### Current Flow (dev only)
```
Mobile → POST /dev/auth → gets test JWT → sends JWT on all requests → API validates
```

### Production Flow (Google Sign-In via Supabase Auth)
```
Mobile → Google Sign-In (browser-based via expo-auth-session)
      → gets Google ID token
      → passes to Supabase Auth (signInWithIdToken)
      → Supabase creates/finds user, returns Supabase session (JWT)
      → Mobile stores JWT in SecureStore
      → sends JWT on all API requests
      → API validates JWT (existing middleware, zero changes)
```

**Key insight: The API doesn't change at all.** It already validates Supabase JWTs. Whether the JWT comes from `/dev/auth` or from Supabase Auth's Google Sign-In flow, the middleware doesn't care — it's the same JWT format signed with the same secret.

### Why Google Sign-In (not email/password)

- **Security**: Google handles credential storage, 2FA, brute force protection. No passwords in our system.
- **UX**: One tap to sign in. No sign-up form, no email verification, no password reset flow.
- **Existing infra**: You already have a Google Cloud project for Calendar integration. Same project, new OAuth client.
- **Friend testing**: When friends test, they sign in with their Google account. Instant multi-user with zero work.

### What About the Google Calendar OAuth?

These are **two separate OAuth flows** that coexist:

| Concern | Auth Provider | Purpose | Where Configured |
|---------|--------------|---------|-----------------|
| **Identity** (who are you?) | Supabase Auth + Google | Sign in to the app | Supabase dashboard + Google Cloud Console |
| **Calendar access** (read your events) | Direct Google OAuth | Connect calendar (optional) | API env vars + Google Cloud Console |

Same Google Cloud project, but different OAuth clients and different scopes. Identity uses `openid profile email`. Calendar uses `calendar.events.readonly`. They don't interfere.

---

## Infrastructure Setup

### 1. Remote Supabase Project

**Who:** You (manual, ~20 min)

**Steps:**
1. Go to [supabase.com](https://supabase.com) and create a new project (free tier)
2. Note down from project settings:
   - `SUPABASE_URL` (e.g., `https://xxxxx.supabase.co`)
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_JWT_SECRET` (Settings → API → JWT Secret)
3. Enable Google Auth provider in Supabase dashboard:
   - Authentication → Providers → Google → Enable
   - Add your Google OAuth client ID and secret (see step 4 below)
   - Set the redirect URL (Supabase provides this — copy it for Google Cloud Console)
4. In Google Cloud Console (same project as Calendar):
   - Create a new OAuth 2.0 client (or reuse existing, but separate is cleaner)
   - Type: "Web application" (for the Supabase server-side exchange)
   - Add the Supabase redirect URI as an authorized redirect
   - Note the client ID and client secret
   - If using native Android sign-in later: create an Android OAuth client with your app's SHA-1 fingerprint
5. Link your local Supabase project to remote:
   ```bash
   cd apps/api
   supabase link --project-ref <your-project-ref>
   ```
6. Push all migrations to remote:
   ```bash
   supabase db push
   ```
7. Verify tables exist in the Supabase dashboard (Table Editor)

**Note:** Production database starts empty. No seed data. You'll create real activities once the app is running.

### 2. API Hosting (Railway)

**Who:** You (manual, ~20 min)

**Why needed:** The mobile app on your phone can't reach `localhost:3001`. The Fastify API needs to be accessible over the internet. Railway provides this with minimal setup.

**Steps:**
1. Sign up at [railway.app](https://railway.app)
2. Create a new project → Deploy from GitHub repo
3. Configure the service:
   - **Root directory:** `apps/api`
   - **Build command:** `pnpm install && pnpm build` (or Railway auto-detects)
   - **Start command:** `node dist/index.js`
   - **Note:** Railway needs to install workspace dependencies. You may need to set root directory to `/` and use `pnpm --filter @tldr/api build` and `pnpm --filter @tldr/api start`. Test this during setup.
4. Set environment variables in Railway dashboard:
   ```
   NODE_ENV=production
   PORT=3001 (or use Railway's PORT)
   HOST=0.0.0.0
   SUPABASE_URL=https://xxxxx.supabase.co
   SUPABASE_ANON_KEY=<from step 1>
   SUPABASE_SERVICE_ROLE_KEY=<from step 1>
   SUPABASE_JWT_SECRET=<from step 1>
   CORS_ORIGIN=<your app's origin, or * temporarily for initial testing>
   GOOGLE_CLIENT_ID=<if you want calendar in prod>
   GOOGLE_CLIENT_SECRET=<if you want calendar in prod>
   GOOGLE_REDIRECT_URI=<your Railway URL>/calendar/callback
   ```
5. Deploy and verify: `curl https://your-app.railway.app/health`
6. Note down your production API URL (e.g., `https://tldr-api-production.up.railway.app`)

**Cost:** Railway's free tier or Hobby plan (~$5/mo) is more than enough.

### 3. Expo / EAS Build Setup

**Who:** Engineering agent (code changes) + You (EAS account + first build)

**Code changes needed (agent):**
- Create `eas.json` with build profiles (development, preview/internal, production)
- Convert `app.json` to `app.config.js` (or add `extra` block) to support dynamic API URL via env vars
- Update `apps/mobile/lib/api-client.ts` to read `extra.apiUrl` properly
- Ensure Android package name is set in config

**Manual steps (you):**
1. Install EAS CLI: `npm install -g eas-cli`
2. Sign up / sign in: `eas login`
3. Configure project: `eas build:configure` (links to your Expo account)
4. Build APK: `eas build --platform android --profile preview`
5. Download APK from the Expo dashboard link
6. Transfer to phone and install (or scan QR from EAS)

**Build profiles in `eas.json`:**
- `development` — dev client for local testing with dev server
- `preview` — APK for sideloading (what you want now). Sets `EXPO_PUBLIC_API_URL` to your Railway URL.
- `production` — AAB for Play Store (later)

---

## Authentication Implementation (Agent Work)

### What the engineering agent builds:

1. **Add Supabase JS client to mobile**
   - Install `@supabase/supabase-js` and `expo-secure-store`
   - Create a Supabase client configured with production URL + anon key
   - Use `expo-secure-store` as the storage adapter for session persistence

2. **Auth context/provider**
   - Wrap the app in an auth provider that tracks session state
   - On mount: check for existing session in SecureStore (auto-restore)
   - Listen to Supabase auth state changes
   - Expose: `session`, `user`, `signIn()`, `signOut()`, `isLoading`

3. **Login screen**
   - Simple, calm screen matching the app's design language
   - Single "Sign in with Google" button
   - Uses `expo-auth-session` or Supabase's `signInWithOAuth` (browser redirect)
   - After successful auth: navigates to main app
   - Error state: gentle message, retry button

4. **Token integration with API client**
   - Replace the current `_authToken` module var with Supabase session's access token
   - `api-client.ts` reads token from Supabase session (not a manual setter)
   - Token refresh is handled automatically by Supabase client

5. **Logout**
   - Add a temporary logout button (e.g., on Overview screen header, or a minimal profile/settings area)
   - Calls `supabase.auth.signOut()`, clears session, returns to login screen

6. **Auth gating**
   - If no session: show login screen
   - If session exists: show main app (tabs)
   - Loading state while checking session: show splash/loading

7. **Keep dev auth working**
   - `useDevAuth` continues to work in `__DEV__` mode for local development
   - Production path uses Supabase Auth
   - Both produce valid Supabase JWTs — API doesn't care which

### What the agent does NOT need to change:
- API auth middleware (already validates Supabase JWTs)
- API routes (already user-scoped)
- Domain types or contracts
- Database schema (Supabase Auth manages `auth.users` separately)

---

## Deep Linking for OAuth Callback

Google Sign-In via browser redirect needs a way to return to your app after authentication. This requires:

- **Android:** An `intentFilter` or app scheme (e.g., `tend://`) configured in `app.config.js`
- **Web:** A redirect URL (simpler — just a URL path)

Supabase Auth handles the redirect mechanics. The mobile app needs to:
1. Register a deep link scheme (e.g., `tend://auth/callback`)
2. Configure this as the redirect URL in Supabase Auth settings
3. Handle the callback in the app (Supabase client does this automatically with `expo-auth-session`)

The engineering agent will handle this as part of the auth implementation.

---

## Release Process, Env Vars, Security Checklist

> **Moved to `RUNBOOK.md` §11–14.** See that file for the canonical production operations reference.

---

## Tasks

> **Formalized in `TASKS.md` → Phase 13.** See that file for the canonical task list with acceptance criteria and dependencies.

| # | Task | Owner | TASKS.md ID |
|---|------|-------|-------------|
| 1 | Provision remote Supabase + configure Google Auth | Human | P13-T01 |
| 2 | Configure Google OAuth credentials | Human | P13-T02 |
| 3 | Deploy API to Railway | Human | P13-T03 |
| 4 | Configure Expo for production builds + rename to Tend | Agent | P13-T04 |
| 5 | Add Supabase Auth + Google Sign-In to mobile | Agent | P13-T05 |
| 6 | First EAS Build → APK → install + smoke test | Human | P13-T06 |

---

## Resolved Decisions

1. **Railway monorepo strategy**: Try the pnpm filter approach first (root directory = repo root, build command = `pnpm --filter @tldr/api build`). Fall back to Dockerfile if Railway struggles with pnpm workspaces.

2. **Google OAuth consent screen mode**: "Testing" mode (up to 100 test users). No need to publish/verify with Google.

3. **CORS in production**: Start with `*` to unblock testing. Tighten to specific origin once confirmed working. Config change only.

4. **Expo app scheme**: `tend://` for deep linking. Set in `app.config.js`.

---

## What's NOT in Scope for Launch

These are intentionally deferred. Documenting them so no one asks "why didn't we...":

- **Play Store listing** — APK sideloading is sufficient for personal use + friend testing
- **iOS build** — Android first. iOS is supported: see **`docs/ios-build-checklist.md`** (what to do to build) and **`docs/ios-beta-distribution.md`** (how to get a beta to testers).
- **CI/CD pipeline** — Manual builds are fine at this scale. Automate when it becomes painful.
- **Custom domain for API** — Railway's default URL is fine.
- **Settings screen** — Logout can be a header button. No other settings needed yet.
- **Onboarding flow** — Empty states are good enough for a user who built the app.
- **Dark mode** — Not blocking.
- **Offline support** — Optimistic updates handle brief gaps. True offline can wait.
- **Google Calendar connect UI** — Calendar features are optional. Can be wired up later.
