# Agent Workflow Tiers — Balancing Quality and Cost

Use this to choose how much context and documentation to load so routine tasks cost less while complex work stays safe.

## When to Use Each Tier

| Use **Light** when the ticket is… | Use **Full** when… |
|-----------------------------------|--------------------|
| Single package (e.g. mobile-only UI, domain-only change) | Multiple packages or contract + API + UI |
| No DB/schema/OpenAPI changes | DB migrations, OpenAPI, or schema touched |
| Bug fix or small polish in a known area | New feature, phase boundary, or unclear scope |
| You are continuing in the same session as the last handoff | New session, new phase, or after a long gap |
| Clearly scoped and no architecture decision needed | Architecture-affecting decision or DECISIONS.md may apply |

When in doubt, use **Full**.

---

## Light Tier

**Goal:** Minimal context load and short handoff so small tasks don't pay full-doc cost.

### Before starting (Light)

1. Read **only**:
   - `TASKS.md` — find the next `todo` ticket and its acceptance criteria
   - **Latest handoff entry** in `AGENT_HANDOFF.md` (last `---` block) for current status
2. Confirm the ticket ID you're working on.
3. Do **not** re-read ARCHITECTURE, DECISIONS, or RUNBOOK unless the task explicitly needs them (e.g. you change API shape or add a migration).

### After completing (Light)

1. Update `TASKS.md`: set ticket status to `done`.
2. **Trim `AGENT_HANDOFF.md` if needed:** Count handoff entries below the `## Minimal Example Entry` section (each entry is separated by `---`). If there are **more than 4**, move the oldest entry/entries to `docs/archive/AGENT_HANDOFF_archive.md` (append-only) until only 4 remain. Then append your new entry.
3. Append **one short handoff block** at the bottom of `AGENT_HANDOFF.md` (see template below). Skip the long 9-section template.
4. If you made an architecture-affecting change, add an ADR to `DECISIONS.md` and note it in the short handoff.
5. Run quality gates only for the layers you touched (same as now).

### Short handoff template (Light)

```markdown
## Handoff — YYYY-MM-DD (Light)

- Ticket: `P*-T*` — done
- Summary: [1 sentence: what was done]
- Files changed: [paths, comma-separated]
- Validation: [e.g. `pnpm --filter @tldr/api test` — pass]
- Next: [next ticket ID and one concrete step]
---
```

---

## Full Tier

**Goal:** Full context and structured handoff for complex work, phase boundaries, and clean handoff to another session.

### Before starting (Full)

Use **focused reads** so large docs don't force loading old content. Read only what's needed:

| Doc | What to read (focused) |
|-----|------------------------|
| **AGENT_HANDOFF.md** | The **template** (from top through "Minimal Example") + only the **last 2–3 handoff entries** (from the bottom, blocks separated by `---`). Treat everything above that as history; do not load. |
| **TASKS.md** | **Status legend**; then find the **current phase** (first phase that has a `todo`). Read that phase in full. Read the **next phase** header and first 1–2 tickets for context. Do **not** load `TASKS_ARCHIVE.md` — it holds archived phases (1–17) for history only. |
| **ARCHITECTURE.md** | Read the **Quick reference** at the top first, then **Guiding Principles**, **Monorepo Structure**, and the **sections that apply to your ticket** (e.g. Backend and Data, API and Contracts). Skip sections that don't apply. |
| **DECISIONS.md** | Read the **summary at top** (if present), then **skim** ADR titles/IDs; **read full text** only for ADRs that touch your area or when you need to add a new decision. |
| **RUNBOOK.md** | **Recommended Package Scripts** and **Local Development Workflow**. Read **Supabase Workflow** and **OpenAPI and Contract Workflow** only if the task touches DB or API contracts. |

2. Confirm the ticket you're working on.

### After completing (Full)

1. Update `TASKS.md`: set ticket status to `done`.
2. Update `DECISIONS.md` if you made an architecture-affecting choice.
3. **Trim `AGENT_HANDOFF.md` if needed:** Count handoff entries below the `## Minimal Example Entry` section (each entry is separated by `---`). If there are **more than 4**, move the oldest entry/entries to `docs/archive/AGENT_HANDOFF_archive.md` (append-only) until only 4 remain. Then append your new entry.
4. Append a **full** handoff entry at the bottom of `AGENT_HANDOFF.md` using the structured template there (sections 1–9, resume prompt, etc.).
5. Run quality gates for every layer touched.

---

## Quality Gates (Both Tiers)

- **Same.** For every ticket, run typecheck and tests for the packages you changed. No skipping.
- Light tier only reduces **context read** and **handoff length**, not verification.

---

## Optional: User Hint

You can start a task with a hint so the agent picks a tier:

- *"Do P11-T05 in **light** mode — mobile-only copy change."*
- *"Use **full** workflow — we're adding a new API and migration."*

If no hint is given, the agent chooses based on the table above.

---

## Doc hygiene (keep Full workflow cheap over time)

Docs grow; these habits keep the "full" read from getting heavier.

- **AGENT_HANDOFF.md**
  Archival is embedded in the "After completing" steps above — no separate action needed. The rule: keep at most **4 entries** below `## Minimal Example Entry`; move older ones to `docs/archive/AGENT_HANDOFF_archive.md` (append-only) before each new append.

- **TASKS.md**  
  No need to delete done phases; the focused read (current phase in full, done phases as header + IDs only) avoids loading them. If you ever want to trim: keep phase header + ticket ID + status per done phase and drop long deliverables/acceptance criteria, or move done-phase detail to an archive file.

- **DECISIONS.md / ARCHITECTURE.md / RUNBOOK.md**  
  Keep a short **"Summary" or "Quick reference"** at the top (3–5 bullets) so the agent can satisfy "read ARCHITECTURE" by reading that plus the one section that applies. Update the summary when the doc meaningfully changes.
