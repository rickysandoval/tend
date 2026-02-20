# Architecture Decisions (MVP)

This document defines implementation constraints for the Personal Continuity app so contributors and agents make consistent, maintainable choices.

**Quick reference (Full workflow):** Domain in `packages/domain`; contracts in `packages/contracts` (OpenAPI first); API in `apps/api` (thin glue); UI in `apps/mobile`. No business logic in route handlers or UI. Vertical slices: contract → domain → API → UI. See `AGENT_WORKFLOW_TIERS.md` for focused-read rules.

## Product and Platform Scope

- Frontend: React Native + Expo + TypeScript
- Primary targets: Android and Web
- Secondary target: iOS (best effort parity in MVP)
- Repo shape: Monorepo
- API style: REST + OpenAPI

## Architecture Status

- Step status: In progress but now formalized for agent execution.
- This file is the source of truth for implementation defaults unless superseded by a newer decision in `DECISIONS.md`.
- If `prd.md` and this file conflict, this file governs technical implementation and `prd.md` governs product intent.

## Guiding Principles

- Keep architecture calm and understandable; optimize for long-term refactorability.
- Separate presentation concerns from domain/business logic.
- Prefer small, composable modules over large multi-responsibility files.
- Use contracts and schemas early to reduce rework later.
- Keep costs low and operational burden light.
- Avoid unnecessary vendor lock-in while shipping quickly.

## Monorepo Structure (Planned)

- `apps/mobile`: Expo application (Android/iOS/Web)
- `apps/api`: Node REST API
- `packages/domain`: Shared domain types, validators, and pure business rules
- `packages/contracts`: OpenAPI spec and generated client/types
- `packages/ui`: Shared presentational UI primitives (optional in MVP)

## Backend and Data

- Backend services:
  - Supabase: Postgres, Auth, managed persistence
  - Node API service: REST endpoints, domain orchestration, auth/session policy
- Database strategy:
  - Postgres-first schema design with explicit migrations
  - Timestamps and stable IDs on all entities
  - Model for lifecycle transitions and append-only touchpoint history
- Portability:
  - Keep domain logic in API/domain layer (not in vendor-specific DB policies)
  - Avoid tightly coupling core rules to Supabase-specific features

## Authentication and Authorization

- MVP auth provider: Google Sign-In
- Session strategy:
  - Use provider identity for user authentication
  - API enforces authenticated access to user-scoped resources
- Calendar is not in the current product plan (see ROADMAP). If added later, auth choices would support calendar consent and token handling.

## API and Contracts

- REST API with OpenAPI as a first-class artifact.
- OpenAPI spec must be updated with every endpoint change.
- Favor explicit resources and transition endpoints, for example:
  - `/activities`
  - `/objectives`
  - `/touchpoints`
  - `/activities/{id}/transitions`
- Design for future AI/agent use:
  - Clear verbs, predictable payloads, deterministic errors, and idempotent writes where possible
  - Machine-readable docs and examples

## State Management and React Practices

The following rules are mandatory for maintainability:

- No giant components with mixed concerns.
- Keep simple UI state local:
  - transient UI state such as modal visibility, expanded sections, and input drafts remains in component-local state
- Keep important app state centralized and typed:
  - server-backed entities and shared session state live in dedicated data/state layers
- Derive state instead of duplicating it:
  - compute filtered lists, counts, and status labels from canonical sources
  - avoid storing mirrored data that can go stale
- Separate logic from rendering:
  - extract business logic into hooks/services/use-cases
  - keep presentational components as pure as possible
- Keep side effects isolated:
  - data fetching, persistence, and subscriptions belong in hooks/adapters, not render trees
- Prefer composition over deep prop drilling:
  - split complex screens into focused subcomponents and hooks
- Keep module boundaries explicit:
  - UI -> application hooks/use-cases -> domain rules -> infrastructure adapters

Vercel/React-style best-practice alignment:

- Minimize client complexity in render paths.
- Keep components small and intention-revealing.
- Use predictable data flow and avoid hidden mutable shared state.
- Move expensive or reusable transforms into memoized selectors/helpers when justified.

## Agentic Workflow Constraints

These constraints exist to support long-running and multi-agent development without quality drift.

- Work slicing:
  - Every task should map to a small, reviewable unit with explicit acceptance criteria.
  - Prefer vertical slices (contract -> domain -> API -> UI) over broad horizontal rewrites.
- Ownership boundaries:
  - `packages/domain` contains pure business rules and invariants.
  - `packages/contracts` owns API schema/contracts and generated types.
  - `apps/api` handles orchestration, persistence adapters, and auth policy enforcement.
  - `apps/mobile` handles presentation and app-facing interaction logic only.
- Contract-first changes:
  - For API shape changes, update OpenAPI/contracts first, then implementation.
  - Do not merge endpoint behavior changes without contract updates.
- Handoffs:
  - Agents must leave concise context in commit messages and/or PR descriptions: what changed, why, and what remains.
  - Any deferred work must include a concrete follow-up item, not a vague note.
- Safety checks before handoff:
  - Run relevant tests for changed layers.
  - Verify no newly introduced lint/type errors in touched files.
  - Record architecture-impacting choices in `DECISIONS.md`.

## Offline and Sync Strategy (MVP)

- Use a light local-first model:
  - optimistic updates for common writes
  - persistent outbox queue for offline/failed mutations
  - retry with backoff and clear failure states
- Conflict policy in MVP:
  - last-write-wins with timestamps
  - preserve touchpoint history for auditability

## Google Calendar (Deferred to ROADMAP)

Calendar integration is not in the current product plan. ROADMAP.md lists it as a maybe to flesh out later. If we add it later: contract scaffolding and API/DB already exist; remaining work would be OAuth UX, event fetch/sync, and upcoming-week presentation on Overview.

## Testing Baseline

- Backend:
  - unit tests for domain rules and lifecycle transitions
  - integration tests for API + DB critical paths
- Frontend:
  - tests for pure hooks/logic modules
  - component tests for key user flows/screens
- E2E:
  - minimal smoke flows only in MVP

Any new feature should include tests in the layer(s) it changes.

## Deployment and Cost Strategy

- Recommended MVP hosting:
  - Supabase for DB/Auth
  - Railway (or Render) for Node API
- Rationale:
  - low setup overhead
  - affordable for personal project usage
  - keeps architecture portable enough for future migration

## Explicit Anti-Patterns

Do not ship code that:

- mixes business logic and large JSX/UI trees in one file
- duplicates derived state across multiple stores/components
- directly couples core domain behavior to UI framework internals
- adds hidden global mutable state for convenience
- introduces framework/vendor-specific coupling without a documented reason

## Change Management

For any architecture-affecting change:

- add a short decision entry to `DECISIONS.md`
- update this file if constraints or defaults change
- keep OpenAPI and tests in sync with implementation
