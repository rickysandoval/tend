# Data Layer — Query Keys, Mutations, and Invalidation

This document is the source of truth for the client-side data layer. Use it when adding new mutations, queries, or screens to ensure cache invalidation is correct.

---

## Entity Model

```
LifeArea
  id, name, color
  has many: Threads

Thread
  id, name, state (active | idea | completed | archived)
  lifeAreaId (FK -> LifeArea)
  lastTouchedAt, gentleIntervalDays
  has many: Touchpoints, Objectives

Touchpoint
  id, threadId (FK -> Thread), timestamp, note, source

Objective
  id, threadId (FK -> Thread), label, status (open | completed | archived)
  completedAt, archivedAt
```

**Key side effects (server-side):**
- Completing or reopening an objective creates/removes a touchpoint automatically
- Deleting a thread cascades to its touchpoints and objectives

---

## Query Key Hierarchy

Defined in the hook files. Structure follows `[entity, type, ...params]`.

| Key | Constant | Matches |
|-----|----------|---------|
| `["threads"]` | `threadKeys.all` | All thread queries |
| `["threads", "list"]` | `threadKeys.lists()` | All thread list queries |
| `["threads", "list", params]` | `threadKeys.list(params)` | Specific filtered list |
| `["threads", "detail"]` | `threadKeys.details()` | All thread detail queries |
| `["threads", "detail", id]` | `threadKeys.detail(id)` | Single thread |
| `["lifeAreas"]` | `lifeAreaKeys.all` | All life area queries |
| `["lifeAreas", "list"]` | `lifeAreaKeys.lists()` | All life area list queries |
| `["lifeAreas", "detail", id]` | `lifeAreaKeys.detail(id)` | Single life area |
| `["objectives"]` | `objectiveKeys.all` | All objective queries |
| `["objectives", "list"]` | `objectiveKeys.lists()` | All objective list queries |
| `["objectives", "list", {threadId}]` | `objectiveKeys.listByThread(id)` | Thread-scoped objectives |
| `["objectives", "open"]` | `openObjectivesKey` | Open objectives (overview count) |
| `["touchpoints"]` | `touchpointKeys.all` | All touchpoint queries |
| `["touchpoints", "list"]` | `touchpointKeys.lists()` | All touchpoint list queries |
| `["touchpoints", "list", {threadId}]` | `touchpointKeys.listByThread(id)` | Thread-scoped touchpoints |
| `["touchpoints", "recent", N]` | `touchpointKeys.recent(N)` | Last N days (life-area viz) |
| `["touchpoints", "list", {range}]` | `touchpointKeys.listByRange(since)` | Date range (Review tab) |

TanStack Query uses **prefix matching** — invalidating `["touchpoints"]` invalidates all touchpoint queries.

---

## Screen -> Query Map

| Screen | Queries used |
|--------|-------------|
| Overview (`/`) | `threadKeys.list({state:"active"})`, `lifeAreaKeys.list()`, `openObjectivesKey`, `touchpointKeys.recent(N)` |
| All Threads | `threadKeys.list({limit:100})`, `lifeAreaKeys.list()` |
| Shelf | `threadKeys.list({state:"idea"})`, `lifeAreaKeys.list()` |
| Thread Detail | `threadKeys.detail(id)`, `touchpointKeys.listByThread(id)`, `objectiveKeys.listByThread(id)` |
| Life Area | `lifeAreaKeys.detail(id)`, `threadKeys.list(...)` |
| Review | `touchpointKeys.listByRange(since)`, `threadKeys.list({limit:200})`, `lifeAreaKeys.list()`, `objectiveKeys` (completed + archived) |
| Objectives | `openObjectivesKey` |

---

## Mutation -> Invalidation Map

This is the contract. Every mutation must invalidate all queries whose data it affects.

### Touchpoints

| Mutation | Invalidates |
|----------|-------------|
| Create touchpoint | `touchpointKeys.all`, `threadKeys.lists()`, `threadKeys.detail(threadId)` |
| Update touchpoint | `touchpointKeys.all`, `threadKeys.lists()`, `threadKeys.detail(threadId)` |
| Delete touchpoint | `touchpointKeys.all`, `threadKeys.lists()`, `threadKeys.detail(threadId)` |

### Threads

| Mutation | Invalidates |
|----------|-------------|
| Create thread | `threadKeys.lists()` |
| Update thread | `threadKeys.lists()`, `threadKeys.detail(id)` |
| Transition thread (state change) | `threadKeys.lists()`, `threadKeys.detail(id)` |
| Delete thread | `threadKeys.lists()`, `["touchpoints"]`, `["objectives"]` |

> Delete uses root literal keys to avoid circular imports between hook files.

### Objectives

| Mutation | Invalidates |
|----------|-------------|
| Create objective | `objectiveKeys.lists()`, `openObjectivesKey`, `threadKeys.detail(threadId)` |
| Update objective (no status change) | `objectiveKeys.lists()`, `openObjectivesKey`, `threadKeys.detail(threadId)` |
| Update objective (status change) | above + `touchpointKeys.all` (completing creates a touchpoint server-side) |
| Delete objective | `objectiveKeys.lists()`, `openObjectivesKey`, `threadKeys.detail(threadId)` |

### Life Areas

| Mutation | Invalidates |
|----------|-------------|
| Create life area | `lifeAreaKeys.lists()` |
| Update life area | `lifeAreaKeys.lists()`, `lifeAreaKeys.detail(id)` |

---

## Adding a New Mutation — Checklist

1. Identify which entities are affected server-side (including cascades).
2. Map each affected entity to its query keys using the table above.
3. Invalidate using the most specific key that covers all affected queries:
   - Use `entity.all` when all queries for that entity are affected (e.g. deletes, cascades).
   - Use `entity.lists()` when only list views change (not detail).
   - Use `entity.detail(id)` when only a single record changes.
4. Add the mutation to the table above.

## Adding a New Screen — Checklist

1. Add the screen and its queries to the Screen -> Query Map above.
2. Check whether any existing mutations affect those queries. If so, verify they invalidate them.
3. If the screen is a tab (stays mounted), consider whether `useFocusEffect` is needed as a safety net for cross-tab state changes. This should be the exception, not the rule.

---

## QueryClient Config

File: `hooks/query-client.tsx`

- `staleTime: 30_000` — queries are considered fresh for 30s after fetch
- `retry: 1` — one retry on failure
- `refetchOnWindowFocus: true` — refetches when app returns to foreground
- `focusManager` wired to React Native `AppState` so `refetchOnWindowFocus` works on native (browser `visibilitychange` does not fire in RN)

## Known Circular Import Constraint

`use-touchpoints.ts` and `use-objectives.ts` both import from `use-threads.ts`, so `use-threads.ts` cannot import from them. When `useDeleteThread` needs to invalidate touchpoint/objective queries, it uses root literal keys (`["touchpoints"]`, `["objectives"]`) instead of the typed constants. This is intentional — document it if it comes up again rather than restructuring imports.

If this becomes a recurring pain point, extract all query key constants to a standalone `hooks/query-keys.ts` with no hook imports, then import from there everywhere.
