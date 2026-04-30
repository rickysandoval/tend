# Agent Handoff Protocol (Structured)

Use this template at the end of every meaningful work session so another agent (or future you) can resume with minimal ambiguity.

**Workflow tiers:** For small, single-package tasks use the **Light** tier and the short handoff template in `AGENT_WORKFLOW_TIERS.md`. For complex or multi-package work use the **Full** tier and the template below.

**Full tier read:** When loading this file for Full workflow, read only the **template** (sections above) and the **last 2–3 handoff entries** at the bottom (blocks after the last `---`). Older entries are in `docs/archive/AGENT_HANDOFF_archive.md`; no need to load them for routine work.

## Handoff Quality Bar

A handoff is complete only if it includes:

- current objective and scope boundaries
- exact status of active ticket(s)
- concrete next action that can be started immediately
- validation evidence (tests/checks run)
- known risks/blockers and how to unblock
- migration strategy notes when DB schema/seed/constraints are touched (forward migration vs reset rationale)

## Session Header (Required)

- Date:
- Agent/session identifier:
- Branch name:
- Primary ticket ID(s): (from `TASKS.md`, e.g., `P1-T03`)
- Related docs reviewed:
  - `prd.md`
  - `ARCHITECTURE.md`
  - `IMPLEMENTATION_PLAN.md`
  - `TASKS.md`
  - `DECISIONS.md` (if architecture-impacting)

## 1) Objective and Scope

- Goal for this session (1-2 sentences):
- In-scope:
- Out-of-scope:
- Definition of done for this session:

## 2) Current Status Snapshot

- Ticket status updates:
  - `P*-T*`: `todo|in_progress|blocked|done`
- Progress summary:
  - completed:
  - in progress:
  - not started:

## 3) Changes Made

- Files changed:
  - `path/to/file`
- Why each change was made:
  - `path/to/file`: reason
- Contract or schema changes:
  - OpenAPI updated? `yes/no`
  - DB migration added? `yes/no`
  - Migration strategy note (if DB touched): [forward-only path used, reset requirement, and why]
  - Domain invariant changed? `yes/no`

## 4) Validation Evidence

- Commands run:
  - `pnpm ...`
- Results:
  - lint:
  - typecheck:
  - tests:
- Manual verification performed:
  - flow/screen/endpoint:
  - observed result:

## 5) Risks, Blockers, and Assumptions

- Risks introduced:
- Open questions:
- Blockers (if any):
  - blocker:
  - required input/decision:
  - workaround attempted:
- Assumptions made:

## 6) Next Action (Must Be Immediately Actionable)

- Recommended next ticket:
- First concrete step:
- Expected outcome after next step:
- If next step fails:
  - fallback path:

## 7) Parallelization Safety Check

Fill this before suggesting multiple concurrent agents.

- Contracts stable for touched scope? `yes/no`
- Any overlapping files/packages with other active work? `yes/no`
- Safe split proposal (if yes):
  - Agent A:
  - Agent B:
  - Agent C:
- If no, why sequential-only:

## 8) Decision Log Update Check

- Architecture-affecting change made? `yes/no`
- If yes:
  - Added/updated entry in `DECISIONS.md`? `yes/no`
  - Decision ID(s):

## 9) Copy-Paste Resume Prompt

Use this as the exact kickoff prompt for the next agent session:

```text
Resume work on ticket <TICKET_ID> using `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, and `TASKS.md` as source of truth. Start by confirming current status from the latest handoff entry, then execute the next action exactly as listed. Keep changes scoped to the ticket acceptance criteria, run lint/typecheck/tests for touched layers, and produce a new structured handoff at the end.
```

---

## Minimal Example Entry

- Date: 2026-02-10
- Agent/session identifier: agent-01
- Branch name: main
- Primary ticket ID(s): `P1-T03`
- Goal for this session: Draft OpenAPI v1 scaffold for core resources.
- Ticket status updates:
  - `P1-T03`: `in_progress`
- Files changed:
  - `packages/contracts/openapi.yaml`
- Validation evidence:
  - `pnpm -w lint` -> pass
  - contract validation -> pass
- Blockers:
  - Need decision on pagination envelope for list endpoints.
- Next action:
  - Finalize error schema and add examples for each core resource.

> Older entries (Phases 13–24) archived in `docs/archive/AGENT_HANDOFF_archive.md`.

---

## Handoff — 2026-04-30 (Light) — Phase 26 complete

- **Tickets:** P26-T01 — done; P26-T02 — done; P26-T03 — done
- **Summary:** Thread merge (Option A — full merge): (1) Contract: added `POST /threads/{threadId}/merge` with `MergeThreadsRequest { sourceThreadIds: string[] }` and `MergeThreadsRequest` schema. (2) Domain: `validateThreadMerge(targetId, sourceIds)` — rejects empty, duplicates, target-in-sources; 4 tests added. (3) API: handler verifies ownership, moves touchpoints + objectives via `UPDATE ... IN (sourceIds)`, archives source threads, returns updated target; integration tests added to `threads.integration.test.ts` (needs `db:start` to run). (4) Mobile: `MergeThreadsRequest` type, `mergeThreads()` API client, `useMergeThreads()` hook (invalidates threads/touchpoints/objectives on success); `EditThreadSheet` gets a "Merge threads into this one" action in the danger zone — two-step flow: thread picker modal (multi-select, shows name + life area) → confirmation modal (warns about archive) → executes merge and closes sheet.
- **Files changed:** `packages/contracts/openapi.yaml`, `packages/domain/src/validation.ts`, `packages/domain/src/validation.test.ts`, `apps/api/src/routes/threads.ts`, `apps/api/src/routes/threads.integration.test.ts`, `apps/mobile/lib/api/types.ts`, `apps/mobile/lib/api/threads.ts`, `apps/mobile/hooks/use-threads.ts`, `apps/mobile/components/EditThreadSheet.tsx`, `TASKS.md`
- **Validation:** All quality gates pass. API integration tests excluded from default `test` run (need `db:start`); run via `pnpm --filter @tldr/api test:integration`.
- **Next:** Phase 27 (Soft Reset) — start with P27-T01 (storage + Settings UI).

---

## Handoff — 2026-04-30 (Light) — Phase 25 complete

- **Tickets:** P25-T01 — done; P25-T02 — done
- **Summary:** Active-thread filtering: (1) Overview activity circle viz now excludes life areas with zero active threads. Fix: added `a.threadCount > 0` to the `includedAreas` useMemo filter in `app/(tabs)/index.tsx`. Root cause was `groupThreadsByLifeArea` explicitly padding empty life area groups even when `useActiveThreadsByLifeArea` passes only active threads. (2) Objectives screen now excludes objectives from non-active threads. Fix: switched `objectives.tsx` from `useThreads({ limit: 100 })` to `useActiveThreads()` and added `threadMetaById.has(id)` guard in `sortedThreadIds` — objectives belonging to non-active threads have no meta entry and are filtered out. Both changes are mobile-only; no API/contract changes required.
- **Files changed:** `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/app/objectives.tsx`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass; `pnpm --filter @tldr/mobile test` — 71/71 pass
- **Next:** Phase 26 (Thread Merge) — start with P26-T01 (contract + domain).

---

## Handoff — 2026-03-01 (Light) — Phase 24 complete

- **Tickets:** P24-T01 — done; P24-T02 — done
- **Summary:** First-run tour (mobile only): (1) Overview nudge: after onboarding, when first-run tour not dismissed, show a compact card below "Your Continuity" with copy "Your threads are here. Tap one to add your first touch — that's how you pick up where you left off." Dismiss via "I'll explore" or X; persisted in onboarding-storage. (2) Thread Detail hint: when user has not dismissed the hint and has not recorded any touch, show hint near Quick touch/Log: "Quick touch = right now. Log = add a note. Either one counts." Dismiss via "Got it" or X. Once user adds any touch (Thread Detail or Shelf) or dismisses, hint never shows again. Storage: firstRunTourDismissed, firstRunThreadHintDismissed, firstTouchRecorded; setFirstTouchRecorded() called on successful create from Thread Detail (Quick/Log) and Shelf (Quick/Log). Reset for onboarding test now clears first-run tour state so testers see the nudge again.
- **Files changed:** `apps/mobile/lib/onboarding-storage.ts`, `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/app/thread/[id].tsx`, `apps/mobile/app/settings.tsx`, `apps/mobile/app/(tabs)/shelf.tsx`, `apps/mobile/components/ShelfThreadCard.tsx`, `TASKS.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck`, `pnpm --filter @tldr/mobile test` — pass
- **Next:** Phase 24 complete. No further tickets in phase.

---

## Handoff — 2026-04-30 (Light) — Phase 27 complete

- **Tickets:** P27-T01 — done; P27-T02 — done
- **Summary:** Soft Reset (Activity Baseline) — mobile only, no API/DB changes. (1) Storage: `lib/reset-storage.ts` with `getResetDate()`, `setResetDate(date)`, `clearResetDate()` using AsyncStorage + web localStorage fallback. (2) Settings UI: "Activity Baseline" section showing current reset date, date picker (DateTimePicker iOS inline / DateTimePickerAndroid.open on Android), clear with Alert confirmation, and calm explanatory copy. (3) `hooks/use-reset-date.ts`: `useResetDate()` reads on mount and on focus (useFocusEffect) so it stays fresh when returning from Settings. (4) Applied reset date: `effectiveLastTouched(lastTouchedAt, resetDate)` returns undefined when lastTouchedAt predates reset date — threads before the reset appear as never-touched. `isGentlyInactive` updated to accept optional override. Applied to: Overview activity viz (filters touchpoints to post-reset only), WhatsNextSection (isQuietForWhatsNext + chip recency use effectiveLastTouched), All Threads screen (last-touched display), ShelfThreadCard (effectiveLastTouchedAt prop), ShelfLifeAreaSection (mostRecentTouch computation + passes effectiveLastTouchedAt to each ShelfThreadCard), shelf.tsx (loads resetDate via useResetDate, passes to ShelfLifeAreaSection). Review tab explicitly unaffected.
- **Files changed:** `apps/mobile/lib/reset-storage.ts` (new), `apps/mobile/hooks/use-reset-date.ts` (new), `apps/mobile/lib/thread-helpers.ts`, `apps/mobile/app/settings.tsx`, `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/components/WhatsNextSection.tsx`, `apps/mobile/app/all-threads.tsx`, `apps/mobile/components/ShelfThreadCard.tsx`, `apps/mobile/components/ShelfLifeAreaSection.tsx`, `apps/mobile/app/(tabs)/shelf.tsx`, `TASKS.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass; `pnpm --filter @tldr/mobile test` — 71/71 pass
- **Next:** Phase 27 complete. All phases 25–27 done. No pending tickets; add new phases to TASKS.md when ready.

---
