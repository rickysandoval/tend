# Life Area Visualization — Implementation Plan

This plan implements the [Life Area Visualization Spec](./life-area-visualization-spec.md): a single, calm "where you've been lately" view as non-overlapping, size-weighted shapes (circles in v1) that pack into a bounded region. It is designed for handoff to the engineering agent.

---

## 1. Requirements Summary

| Requirement | Implementation note |
|-------------|---------------------|
| One shape per life area | One circle per area in v1; organic blobs out of scope. |
| Size = recent thread engagement | Weight from `lastTouchedAt` (and optionally touchpoint count). Formula below. |
| Color = fixed life area accent | Use existing `resolveLifeAreaColor` / LifeAreaGroup.color. |
| No overlap | Circle packing algorithm; circles touch or sit close. |
| Centered, bounded | Layout centered in container; scale to fit a max radius or bounding box. |
| Tap → life area detail | `router.push(\`/life-area/${id}\`)` (existing route). |
| Copy | "Where you've been lately" + optional "Your continuity at a glance." |
| Location | Card on Overview (above life area sections). |
| Empty state | "Touch activities to see them here" (no empty blobs). |
| Scope | Active life areas only (same as Overview). |

---

## 2. Tooling Decision: Roll Our Own Layout + react-native-svg

### 2.1 Options Considered

- **A. Chart library (Victory, react-native-chart-kit, etc.)**  
  Geared to bar/line/pie. We need custom packed circles, not a chart. Rejected.

- **B. d3 (e.g. d3-force, d3-hierarchy)**  
  Powerful but DOM-centric and heavy. We only need positions; we can compute them in JS and render in RN. Rejected for v1 to avoid dependency and conceptual weight.

- **C. Small circle-packing npm package**  
  Possible. We still need to integrate with our weight → radius mapping and centering. A tiny, well-tested packer could be used later if we want to swap.

- **D. Roll our own layout + react-native-svg**  
  Layout: pure function `(weights) → { x, y, r }[]` (e.g. circle packing: place largest at center, then place each next tangent to two existing or to boundary; scale to fit). Rendering: `react-native-svg` for circles (and future blobs). No new chart dependency; full control.

### 2.2 Recommendation (Accepted)

- **Layout:** Roll our own circle packing in the mobile app (e.g. `apps/mobile/lib/circle-packing.ts`). Pure function, easy to unit test. Input: list of radii (or weights that we convert to radii); output: positions + radii, centered and scaled to a bounded region.
- **Rendering:** Add **react-native-svg** and draw circles (and later, if needed, blob paths) in a dedicated component. Standard in React Native, works on Android/iOS/Web.
- **No new API:** Weights derived client-side from existing Overview data (activities grouped by life area; `lastTouchedAt` per group).

See **ADR-0019** in `DECISIONS.md` for the recorded decision.

---

## 3. Data and Weight Formula

- **Source:** Same as Overview: `useActiveActivitiesByLifeArea()`. We get `LifeAreaGroup[]` with `id`, `name`, `color`, `activities`, `lastTouchedAt`.
- **Weight (v1):** Monotonic in "more recent activity → larger." Suggested formula:
  - Option A: **Recency-only.**  
    `weight = max(0, 8 - daysSinceLastTouch)` so that "touched today" ≈ 8, "a week ago" ≈ 1, "never" = 0.  
  - Option B: **Inverse decay.**  
    `weight = 1 / (1 + daysSinceLastTouch)` (e.g. 1 when touched today, ~0.5 at 1 day, smaller after).
- **Minimum size:** Use a small minimum radius for areas with no recent touches so "quiet" areas are still visible (no "zero" punishment).
- **Radii from weights:** Normalize weights to a target range (e.g. min radius 12pt, max 48pt), then run packing on those radii.

**Out of scope for v1:** Touchpoint counts in last 7 days (would require API or client aggregation of touchpoints). We can add later if we want "sum of touches" instead of "recency of last touch."

---

## 4. Layout Algorithm (Circle Packing)

1. **Input:** List of radii `r_1 … r_n` (sorted descending).
2. **Place first circle** at origin (center of container).
3. **For each next circle:** Place it so it is tangent to two already-placed circles (or one circle + container boundary) and does not overlap any other. Classic "front chain" or "place next to two" circle packing.
4. **Center the composition:** Compute centroid of circle centers; translate so centroid is at container center.
5. **Scale to fit:** Scale all positions and radii so the whole composition fits inside a max radius (e.g. 0.45 * min(width, height) of the card).
6. **Output:** `{ id, x, y, r }[]` in container coordinates (e.g. origin at center of SVG viewBox).

Implementation lives in `apps/mobile/lib/circle-packing.ts` (or similar). Unit tests: given radii, output has no overlapping circles and is bounded.

---

## 5. Component and File Boundaries

- **`apps/mobile/lib/weight-from-life-areas.ts`** (or inside existing `life-areas` lib):  
  `lifeAreaGroupsToWeights(groups: LifeAreaGroup[], formula: 'recency' | 'inverse-decay'): { id, name, color, weight }[]`  
  Converts lastTouchedAt (and optionally thread count) to a weight per area. No I/O.

- **`apps/mobile/lib/circle-packing.ts`** (new):  
  `packCircles(radii: number[], options?: { maxRadius, padding }): { x, y, r }[]`  
  Pure function. Sorted by radius descending; returns centered, scaled positions.

- **`apps/mobile/components/LifeAreaVisualization.tsx`** (new):  
  - Accepts `items: { id, name, color, x, y, r }[]` (or receives weights and runs packing internally).  
  - Renders an SVG (react-native-svg) with one circle per item; fill = life area color; optional subtle stroke.  
  - Tap on circle → `onSelect(id)` (Overview will call `router.push(\`/life-area/${id}\`)`).  
  - Title: "Where you've been lately"; optional subtitle.  
  - Empty state: no circles, show "Touch activities to see them here" (or reuse existing empty tone).

- **Overview integration:** In `apps/mobile/app/(tabs)/index.tsx`, add a card (e.g. after "This Week" / "What's Next?", before life area sections).  
  - Data: `useActiveActivitiesByLifeArea()` → compute weights → run packing → pass to `LifeAreaVisualization`.  
  - If no areas or all weights zero, show empty state only.

---

## 6. Task Order (Vertical Slices)

1. **P15-T01 — Weight computation**  
   Implement `lifeAreaGroupsToWeights` (or equivalent) and wire a simple recency formula. No UI. Unit test.

2. **P15-T02 — Circle packing layout**  
   Implement `packCircles` in `apps/mobile/lib/circle-packing.ts`. Unit tests: no overlap, bounded, centered.

3. **P15-T03 — LifeAreaVisualization component**  
   Add react-native-svg; build card with SVG circles, tap handling, copy, empty state. Use existing life area colors.

4. **P15-T04 — Overview integration**  
   Add the card to Overview, wire `useActiveActivitiesByLifeArea` → weights → packing → component. Ensure empty and single-area cases look correct.

---

## 7. Acceptance Criteria (E2E)

- On Overview, a "Where you've been lately" card appears (above life area sections).
- Card shows one circle per active life area; size reflects recent activity (larger = more recent); color = life area accent; no overlap; composition centered and bounded.
- Tapping a circle navigates to that life area's detail screen.
- When there are no life areas or no recent touches, the card shows a calm empty state (no empty blobs).
- Copy and visuals match the spec (calm, minimal, no numbers on shapes).

---

## 8. Risks and Follow-ups

- **Formula tuning:** v1 uses a simple recency formula; we may later switch to "touchpoints in last 7 days" and/or add a backend hint. Keep weight computation behind a small interface so we can swap.
- **Organic blobs:** Spec defers overlapping/organic blobs. If we add them later, we can keep the same layout positions and replace SVG circles with blob paths (e.g. superellipse or procedural blobs).
- **Animation:** Spec says optional; we can add gentle resize/reposition on data change after layout is stable.

---

## 9. Handoff to Engineering

- **Spec:** `docs/life-area-visualization-spec.md`
- **This plan:** `docs/life-area-visualization-implementation-plan.md`
- **Tasks:** Phase 15 in `TASKS.md` (P15-T01 through P15-T04)
- **ADR:** ADR-0019 in `DECISIONS.md` (tooling: roll our own layout + react-native-svg)

Execute in order: P15-T01 → P15-T02 → P15-T03 → P15-T04. Run mobile typecheck and tests after each task. No API or contract changes required for v1.
