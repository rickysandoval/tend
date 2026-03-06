# Docs index — where to look

This directory holds detailed specs, plans, and references. **Start from the root map** (`.cursorrules` → `TASKS.md` + handoff); use this index when a task points here or when you need deeper context.

| Area | File | When to read |
|------|------|----------------|
| **Data layer** | `data-layer.md` | Query keys, mutation->invalidation map, new mutation checklist |
| **UI / components** | `SlideUpSheet-ideal-pattern.md` | Bottom sheets, slide-up UX reference |
| | `BottomSheet-component-plan.md` | BottomSheet API, migration notes |
| | `ui-patterns.md` | Shared UI patterns |
| **Features / product** | `life-area-visualization-spec.md` | Life area viz product spec |
| | `life-area-visualization-implementation-plan.md` | Implementation plan for viz |
| | `feedback-by-feature.md` | Feedback and feature notes |
| **Build / distribution** | `ios-build-checklist.md` | iOS build and release |
| | `ios-beta-distribution.md` | iOS beta distribution |
| **Archive** | `archive/AGENT_HANDOFF_archive.md` | Old handoff entries (append-only) |

Root-level docs (not in `docs/`) are the system of record for execution:

- **ARCHITECTURE.md** — Constraints, package layout, guiding principles
- **DECISIONS.md** — ADRs; read when the task touches an area or you add a decision
- **RUNBOOK.md** — Local dev, DB, OpenAPI, deployment, security
- **AGENT_HANDOFF.md** — Latest session state; read template + last 2–3 entries only
- **TASKS.md** — Current phase and tickets

When adding a new doc under `docs/`, add a row above and keep this index short (one line per file).
