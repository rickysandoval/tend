# Tend

A calm, anti-guilt continuity hub for solo users. Track what you're working on, what's gone quiet, and what you're incubating — without pressure, streaks, or shame.

**Philosophy:** Presence over progress. Touching a thread IS the value.

---

## What's in this repo

| Package | Path | Description |
|---------|------|-------------|
| Mobile app | `apps/mobile/` | React Native + Expo (Android, iOS, Web) |
| API | `apps/api/` | Fastify + Supabase (Postgres) |
| Domain | `packages/domain/` | Pure TS types, validators, state machines |
| Contracts | `packages/contracts/` | OpenAPI spec — source of truth for all endpoints |

---

## Getting started

### Prerequisites
- Node.js 20+
- pnpm 10+
- Supabase CLI (`brew install supabase/tap/supabase`)
- Expo Go or Android emulator for mobile

### Install

```bash
pnpm install
```

### Run locally

Start the local Supabase instance first:

```bash
pnpm --filter @tldr/api supabase:start
pnpm --filter @tldr/api db:migrate
```

Then start the API and mobile app in parallel:

```bash
pnpm dev
```

- API runs at `http://localhost:3000`
- Mobile runs via Expo dev server (scan QR with Expo Go, or press `a` for Android, `w` for web)

### Verify everything works

```bash
pnpm verify   # lint + typecheck + unit tests
```

---

## Key docs

| Document | Purpose |
|----------|---------|
| [PRODUCT_STATE.md](PRODUCT_STATE.md) | **Current truth** — screens, data model, API, known gaps |
| [prd.md](prd.md) | Product philosophy, design values, and feature specs |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical decisions, package structure, data flow |
| [DECISIONS.md](DECISIONS.md) | Architecture decision records (ADRs) |
| [TASKS.md](TASKS.md) | Current work queue (phase-based task board) |
| [ROADMAP.md](ROADMAP.md) | Future direction and deferred features |
| [RUNBOOK.md](RUNBOOK.md) | Deployment, Railway, EAS Build, env vars |
| [AGENT_HANDOFF.md](AGENT_HANDOFF.md) | Agent session handoff protocol + recent history |

---

## Deployed infrastructure

- **API**: Railway (`https://tldrapi-production-715f.up.railway.app`)
- **Database + Auth**: Supabase (project `stovvbejdxsxewyprrby`)
- **Mobile**: EAS Build (Android APK `com.rickysan.tend`)
- **CI**: GitHub Actions — typecheck + unit tests on push/PR
