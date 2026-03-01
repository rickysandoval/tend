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

> Older entries (Phases 13–20) archived in `docs/archive/AGENT_HANDOFF_archive.md`.

---

## Handoff — 2026-03-01 (Light) — Phase 21 complete

- **Tickets:** P21-T01 — done; P21-T02 — done
- **Summary:** Log Touch with date/time: (1) Thread Detail primary zone now has Quick touch (one tap, current time, no note) and Log (opens bottom sheet with date, time, note; default now, focus on note; save creates touchpoint). EditTouchpointSheet extended for create mode (touchpoint=null, threadId, onCreate). (2) Shelf cards: Quick touch (one tap) + Log (opens same Log touch sheet for that thread). No API/contract changes; POST /touchpoints already accepts timestamp.
- **Files changed:** `apps/mobile/components/EditTouchpointSheet.tsx`, `apps/mobile/app/thread/[id].tsx`, `apps/mobile/app/(tabs)/shelf.tsx`, `apps/mobile/components/ShelfLifeAreaSection.tsx`, `apps/mobile/components/ShelfThreadCard.tsx`, `TASKS.md`, `PRODUCT_STATE.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck`, `pnpm --filter @tldr/mobile test` — pass
- **Next:** Phase 21 complete. No further tickets in phase; next phase in TASKS.md when added.

---

## Handoff — 2026-03-01 (Light) — Phase 22 complete

- **Tickets:** P22-T01 — done; P22-T02 — done; P22-T03 — done
- **Summary:** Week/Month in Review (Review tab): (1) Third tab "Review" with calendar icon; route `(tabs)/review.tsx`. Range selector "This week" / "This month" (session state). Empty state when no touchpoints in range ("Nothing this week yet" / "A quiet week. That's okay too."). (2) Day-by-day timeline: touchpoints fetched via GET /touchpoints?since=&limit=500 (no threadId); grouped by calendar day (local time); reverse-chrono; each day shows thread name + life area; tap row → thread detail. Expand/collapse per day to show touchpoint notes (only when notes exist). (3) Objectives block: fetch completed objectives, filter client-side by completedAt in range; section "Objectives completed this week/month" with list (label + thread name), tap → thread detail; calm empty line when none.
- **Files changed:** `apps/mobile/app/(tabs)/_layout.tsx`, `apps/mobile/app/(tabs)/review.tsx` (new), `apps/mobile/hooks/use-touchpoints.ts`, `TASKS.md`, `PRODUCT_STATE.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass
- **Next:** Phase 22 complete. No further tickets in phase; next phase in TASKS.md when added.

---

## Handoff — 2026-03-01 (Light) — Phase 23 complete

- **Tickets:** P23-T01 — done
- **Summary:** First-run onboarding wizard (mobile only, no API/contract/DB changes). Trigger: Overview redirects to `/onboarding` when `allThreads.length === 0` after data loads. Three-step wizard: (1) Welcome — "No streaks. No guilt. Just pick up where you left off." + Get started + Skip setup; (2) Life Areas — 9 suggestion chips with palette colors (Work/ocean, Health/sage, Hobbies/amber, Learning/lavender, Creative/rose, Home/terra, Social/teal, Finance/forest, Self Care/plum) + custom area input; (3) Threads — suggestion chips per selected area + custom thread input per area. "Start tending" creates life areas then threads sequentially via `mutateAsync()` then navigates to `/(tabs)`. "Skip setup" link on steps 2 and 3. Also updated `.expo/types/router.d.ts` to include `/onboarding` typed route (auto-generated file; will be regenerated on next dev-server start).
- **Files changed:** `apps/mobile/app/onboarding.tsx` (new), `apps/mobile/app/(tabs)/index.tsx` (onboarding redirect useEffect), `apps/mobile/app/_layout.tsx` (Stack.Screen for onboarding), `apps/mobile/.expo/types/router.d.ts` (typed route added), `TASKS.md`, `AGENT_HANDOFF.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass; `pnpm --filter @tldr/mobile test` — 71/71 pass
- **Next:** Phase 23 complete. No further tickets; next work item when added to TASKS.md.

---


## Handoff — 2026-03-01 (Light) — Onboarding dev reset

- **Ticket:** (untracked, dev-tooling follow-up to P23-T01)
- **Summary:** Added "Reset for onboarding test" row to Settings > Development section. Tapping it shows a destructive confirmation alert; on confirm, fetches all threads (limit 200, all states) and deletes each via the existing DELETE /threads/:id API, invalidates the thread list query cache, then navigates to Overview — which fires the zero-threads redirect to /onboarding.
- **Files changed:** `apps/mobile/app/settings.tsx`
- **Validation:** `pnpm --filter @tldr/mobile typecheck` — pass; `pnpm --filter @tldr/mobile test` — 71/71 pass
- **Next:** No pending tickets. Test the full onboarding flow: Settings → Development → "Reset for onboarding test" → Overview → onboarding wizard.

---

## Handoff — 2026-03-01 (Light) — Phase 24 complete

- **Tickets:** P24-T01 — done; P24-T02 — done
- **Summary:** First-run tour (mobile only): (1) Overview nudge: after onboarding, when first-run tour not dismissed, show a compact card below "Your Continuity" with copy "Your threads are here. Tap one to add your first touch — that's how you pick up where you left off." Dismiss via "I'll explore" or X; persisted in onboarding-storage. (2) Thread Detail hint: when user has not dismissed the hint and has not recorded any touch, show hint near Quick touch/Log: "Quick touch = right now. Log = add a note. Either one counts." Dismiss via "Got it" or X. Once user adds any touch (Thread Detail or Shelf) or dismisses, hint never shows again. Storage: firstRunTourDismissed, firstRunThreadHintDismissed, firstTouchRecorded; setFirstTouchRecorded() called on successful create from Thread Detail (Quick/Log) and Shelf (Quick/Log). Reset for onboarding test now clears first-run tour state so testers see the nudge again.
- **Files changed:** `apps/mobile/lib/onboarding-storage.ts`, `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/app/thread/[id].tsx`, `apps/mobile/app/settings.tsx`, `apps/mobile/app/(tabs)/shelf.tsx`, `apps/mobile/components/ShelfThreadCard.tsx`, `TASKS.md`
- **Validation:** `pnpm --filter @tldr/mobile typecheck`, `pnpm --filter @tldr/mobile test` — pass
- **Next:** Phase 24 complete. No further tickets in phase.

---
