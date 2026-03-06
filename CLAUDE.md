# Agent Rules — tldr (Personal Continuity App)

> **Shared source of truth.** This file is read by Claude Code. Cursor reads `.cursorrules`, which mirrors this content. Keep them in sync when making changes to either.

You are an autonomous coding agent working on a Personal Continuity app MVP. Follow these rules strictly.

## Agent context map (entry point only)

This file is the **map**, not the manual. Do not grow it into an encyclopedia. For deeper context, go to:

- **What to do:** `TASKS.md` (current phase + ticket acceptance criteria)
- **Current state:** `AGENT_HANDOFF.md` (latest entry only; see tier rules)
- **Constraints:** `ARCHITECTURE.md`, `DECISIONS.md` (focused read by ticket; see `AGENT_WORKFLOW_TIERS.md`)
- **How to run / ops:** `RUNBOOK.md`
- **Detailed specs / plans:** `docs/` (see `docs/README.md` for where to look)

**Repository as system of record.** If a decision or constraint is not in this repo (DECISIONS.md, ARCHITECTURE.md, handoff, or task), treat it as unknown—ask or document it; do not assume from prior chat.

## Fresh Session (New Chat)

When the user says they are starting a **new chat** or gives you a **resume prompt** (e.g. "Pick up from handoff and run Phase X to completion"):
- **Assume no prior chat history.** Do not rely on or refer to any previous conversation.
- **Load context only from:** `TASKS.md`, `AGENT_HANDOFF.md` (latest handoff entry + template if Full tier), and any files or docs the resume prompt or handoff explicitly mentions.
- **Choose workflow tier** from `AGENT_WORKFLOW_TIERS.md` based on the phase/tasks.
- Then proceed with Execution Rules: confirm ticket, work to completion, auto-chain tickets in the phase, write handoff after each ticket.

## Before Starting Any Work

1. **Choose workflow tier** (see `AGENT_WORKFLOW_TIERS.md`). Use **Light** for single-package, no-DB/no-contract, clearly scoped tasks; use **Full** for multi-package, DB/OpenAPI, phase boundaries, or when unsure.
2. **Load context progressively:** Start with TASKS + latest handoff; pull in ARCHITECTURE, DECISIONS, RUNBOOK only when the task needs them (see tier rules). Do not load full docs up front.
   - **Light:** Read only `TASKS.md` and the latest handoff entry in `AGENT_HANDOFF.md`. Skip ARCHITECTURE, IMPLEMENTATION_PLAN, DECISIONS, RUNBOOK unless the task needs them (e.g. API/schema change).
   - **Full:** Read `TASKS.md`, `AGENT_HANDOFF.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `RUNBOOK.md`.
3. Confirm which ticket you're working on before writing any code.

## Execution Rules

- **Auto-chain tickets.** After completing a ticket, immediately pick up the next `todo` ticket (respecting dependency order in `TASKS.md`) and continue working. Do not wait for human confirmation between tickets.
- **One ticket in-flight at a time.** Finish the current ticket fully (quality gates + handoff entry) before starting the next.
- **Hard stop conditions.** Stop and wait for human input if:
  - A ticket requires an architecture-affecting decision not covered by `DECISIONS.md`.
  - A ticket is `blocked` and you cannot unblock it yourself.
  - Tests or typechecks fail after 3 reasonable fix attempts.
  - You reach the end of a phase (all tickets in a phase group are `done`). Write a phase summary in the handoff and pause for review.
- **Vertical slices preferred.** Contract -> domain -> API -> UI, not broad horizontal rewrites.
- **Contract-first for API changes.** Update `packages/contracts/openapi.yaml` before implementation.
- **Domain logic belongs in `packages/domain`.** Not in route handlers, not in UI components.
- **Keep files small and focused.** No mixed business logic + UI in one file.
- **Derive state, don't duplicate it.** Compute filtered lists/counts from canonical sources.

## Database Migration Guardrails (Required)

When a ticket touches schema, migrations, seed data, or DB constraints:

- **Use forward-only local flow by default.** Prefer `pnpm --filter @tldr/api db:migrate` for day-to-day development.
- **Prefer additive schema changes.** Add columns/tables first; avoid destructive rewrites during active iteration.
- **Backfill before hard constraints.** Populate existing rows before adding `not null`, strict checks, or foreign-key assumptions.
- **Avoid drop-and-recreate patterns** unless explicitly justified in ticket notes/handoff.
- **Treat `db:reset` as recovery-only.** Use it when local state is broken or when explicitly needed to validate clean bootstrap behavior.
- **Document migration strategy in handoff** for any DB-affecting ticket (what changed, why it preserves data, when reset is required).

## Quality Gates (Required Before Completing Any Ticket)

Run these checks for every layer you touched:

```bash
# Domain package
pnpm --filter @tldr/domain typecheck
pnpm --filter @tldr/domain test

# Contracts package
pnpm --filter @tldr/contracts validate

# API app
pnpm --filter @tldr/api typecheck
pnpm --filter @tldr/api test

# Full workspace (if touching multiple packages)
pnpm -r typecheck
pnpm -r test
```

All checks must pass before marking a ticket `done`.

## After Completing a Ticket

1. **Update `TASKS.md`**: Set the ticket status to `done`.
2. **Update `DECISIONS.md`**: If you made an architecture-affecting choice, add an ADR entry.
3. **Write a handoff entry** at the bottom of `AGENT_HANDOFF.md`:
   - **Light tier:** Use the short template in `AGENT_WORKFLOW_TIERS.md` (ticket, summary, files, validation, next step).
   - **Full tier:** Use the full structured template in `AGENT_HANDOFF.md` (sections 1-9, resume prompt).
4. **Identify the next ticket** and note it clearly in the handoff.

## Bug Fix Test Evaluation

When fixing any bug, **always evaluate whether a test should be added** before closing the fix. Ask:

1. **Could this have been caught automatically?** If the bug is in a layer that has tests (API routes, domain logic, contracts), a test is almost certainly warranted.
2. **Is there a gap between what tests exercise and what the runtime actually does?** For example, `app.inject()` bypasses HTTP/CORS/network — if the bug lives in that gap, add a test that covers the real behavior.
3. **Is this a category of bug, not just a one-off?** If the same class of mistake could recur (e.g., a dependency upgrade changing defaults), add a regression test that pins the expected behavior.
4. **Is the fix in configuration, not code?** Config bugs (CORS, env defaults, plugin options) are especially prone to silent regressions. A test that asserts the config's observable effect is high-value and low-cost.

If the answer to any of these is yes, **write the test as part of the fix, not as a follow-up.** Include the test in the same commit and note it in the handoff entry.

## Tech Stack Reference

- **Monorepo**: pnpm workspaces
- **Backend**: Fastify (Node), Supabase (Postgres + Auth)
- **Frontend**: React Native + Expo + TypeScript (Android/Web primary, iOS secondary)
- **Domain**: Pure TypeScript in `packages/domain`
- **Contracts**: OpenAPI spec in `packages/contracts/openapi.yaml`
- **Testing**: Vitest (explicit imports, not globals)
- **Auth**: Supabase JWT validated directly in Fastify middleware (HS256)

## Workspace Layout

```
apps/mobile       -- Expo app (Android/iOS/Web)
apps/api          -- Hono REST API
  supabase/       -- Supabase config + SQL migrations
packages/domain   -- Shared domain types, validators, business rules
packages/contracts -- OpenAPI spec and generated types
packages/ui       -- Shared UI primitives (optional in MVP)
```

## Local Dev Commands

```bash
pnpm install                          # install all workspace deps
pnpm --filter @tldr/api db:start      # start local Supabase
pnpm --filter @tldr/api db:migrate    # apply pending migrations (non-destructive default)
pnpm --filter @tldr/api db:reset      # reset + re-apply migrations
pnpm --filter @tldr/api dev           # start API server
pnpm --filter @tldr/api db:stop       # stop local Supabase
```

## Character and Punctuation (Required)

- **Use only ASCII apostrophe** `'` (U+0027) for possessives and contractions. Do not use the Unicode right single quotation mark `'` (U+2019) or other curly/smart apostrophes.
- **Use only straight double quotes** `"` (U+0022) in code and config. Avoid Unicode curly/smart quotes.
- To verify: `pnpm run check:ascii` (fails on curly apostrophes/quotes).

## Lint and Error Messages

When adding or changing a lint, script, or validation: **write the error message so it tells the agent how to fix.** Example: "Use ASCII apostrophe (U+0027). Run `pnpm run check:ascii`."

## Anti-Patterns (Do Not Ship)

- Business logic mixed with large JSX/UI trees in one file
- Duplicated derived state across stores/components
- Core domain behavior coupled to UI framework internals
- Hidden global mutable state
- Vendor-specific coupling without a documented reason in `DECISIONS.md`
- Endpoint behavior changes without updating `openapi.yaml`

## Agent Modes

This repo has three agent personas:

- **Engineering agent** (this file) — Executes tickets, writes code, runs quality gates.
- **Product/UX agent** (`.cursor/rules/product-ux-agent.mdc`) — Ideates on features, critiques UX, generates PRD addendums and new tasks. Does not write code.
- **Tech Lead agent** (`.cursor/rules/tech-lead-agent.mdc`) — Evaluates architecture, reasons about trade-offs, plans technical work, writes ADRs and tasks. Does not write code.

When the user wants to brainstorm features or refine product direction -> Product/UX agent.
When the user wants to discuss architecture, system design, or technical trade-offs -> Tech Lead agent.
When the user wants to build -> Engineering agent (this file).

## If You Get Stuck

- Check `DECISIONS.md` for past context on similar choices.
- If blocked on a decision that needs human input, set ticket to `blocked` in `TASKS.md`, write the specific question in the handoff, and stop.
- Do NOT guess on architecture-affecting decisions. Ask.
