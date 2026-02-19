# Life Area Visualization — Spec

A single, calm visualization that represents the user's life areas as shapes whose **size** reflects recent activity. Shapes are **centered**, **do not overlap**, and can be **pulled together and squished** so the whole composition reads as "your life" in one bounded area.

---

## Product intent

- **Feeling:** "Where I've been lately" — reflective, not judgmental. No scores, no guilt.
- **Role:** Optional glance at how presence is distributed across life areas. Complements the existing list/section Overview.
- **Principle:** Total area is "your life"; each shape is a life area with weight from recent touching. Presence over progress.

---

## What we're building

### Visual

- **One shape per life area** (blob/circle/organic). Soft, rounded; not sharp or chart-like.
- **Size** = recent activity (e.g. touchpoints in last 7 days, or recency of last touch, or a blend — TBD in implementation). Larger = more/recent activity; smaller = quieter. No "zero" punishment — quiet areas are just smaller.
- **Color** = that life area's **fixed** accent color (from app palette). Only size (and optionally opacity for "quiet") varies; color is stable per area.
- **No overlap.** Shapes touch or sit near each other but never overlap. They can be **pulled together and squished** (like physical things with gravity) so they pack into a bounded region.
- **Centered.** All shapes are laid out around a **center**. The composition has a clear middle; shapes orbit or pack around it.
- **Bounded total area.** The overall footprint of the shapes (the "blob of blobs") occupies a defined region that reads as "your life" — e.g. a circle or rounded rect that contains all shapes, or the shapes themselves form that boundary. Not a full-screen scatter; there's a sense of a whole.

### Copy (calm, minimal)

- Title or caption: **"Where you've been lately"** (or similar).
- Optional subtitle: **"Your continuity at a glance."**
- No numbers, no "days ago" on the shapes. Optional: tap could show area name + gentle recency in a tooltip or navigate to life area detail.

### Interaction

- **Tap a shape** → navigate to that life area's detail screen (existing route).
- No drag-to-reorder (layout is data-driven). Animation on data change is optional (e.g. shapes gently resize/reposition when activity data updates).

---

## Layout rules (implementation)

1. **Inputs:** List of life areas with a **weight** each (derived from recent touchpoints / last touched). Optionally count of activities per area.
2. **No overlap:** Use a packing algorithm so shapes are laid out without intersecting. Candidates: circle packing (each area = circle, radius from weight), force-directed with strong repulsion and no overlap, or blob packing with padding. Shapes can be circles for v1; organic blobs can come later.
3. **Centered:** Center of the layout is fixed (e.g. center of a container). Weights determine size; positions are computed so the centroid or the bounding set is centered and shapes cluster around that center.
4. **Squish / gravity:** Shapes "pull together" in the sense that they pack into a compact, connected or near-connected region (no big gaps that suggest "missing" areas). Total footprint is bounded (e.g. max radius or max bounding box) so the composition doesn't sprawl.
5. **Total area = "your life":** Either (a) the union of the shapes visually forms one blob, or (b) they sit inside an explicit soft container (e.g. subtle circle/rounded rect). Avoid a sparse scatter; keep a single "life" region.

---

## Data

- **Source:** Same as Overview — activities grouped by life area, with `lastTouchedAt` (and touchpoint counts if needed). Compute per–life area metric: e.g. "sum of recent touchpoints" or "most recent lastTouchedAt in area" or "count of activities touched in last 7 days." Exact formula can be tuned; must be monotonic in "more recent activity → larger."
- **Empty / no data:** If no life areas or no touchpoints, show a single calm state: e.g. "Touch activities to see them here" or reuse existing empty-state tone. No empty blobs.

---

## Placement in app

- **Where:** Either a dedicated screen/tab, or a **card/section on the Overview** (e.g. above or below "This Week" and life area sections). Recommendation: start as a card on Overview so it's optional and glanceable.
- **Scope:** Active life areas only (areas that have at least one active activity). Or include all life areas with at least one activity in any state; quiet areas just appear smaller. Align with existing Overview filters.

---

## Out of scope for first version

- Overlapping blobs.
- User-draggable positions.
- Different shape types per area.
- Animation (nice-to-have after layout works).
- Numerical labels on shapes.

---

## Design tokens / consistency

- Use existing **life area colors** (from `resolveLifeAreaColor` / palette). Background: existing surface/background. Text for caption: existing typography and secondary text color. Keep the same calm, minimal visual language as the rest of the app.

---

## Summary for implementation

| Aspect | Rule |
|--------|------|
| Shapes | One per life area; soft blob or circle; size = recent activity |
| Color | Fixed per life area (accent); no color change by activity |
| Overlap | None; pack with gravity/squish so shapes touch or sit close |
| Centering | Layout centered; shapes cluster around a middle |
| Bounding | Total layout bounded ("your life" = one region) |
| Tap | Navigate to life area detail |
| Copy | "Where you've been lately" (+ optional "Your continuity at a glance") |
| Data | Life areas + weight from touchpoints / lastTouchedAt |
| Location | Card on Overview (recommended) or dedicated screen |

This spec is enough to implement a first version: centered, non-overlapping, size-weighted life area shapes with a clear "your life" boundary and calm copy.

---

## Implementation notes / revision 1

Applied after first implementation to align with spec and UX feedback.

1. **No overlap (must fix)**  
   Shapes must never overlap — they can touch and squish, but not intersect. Use a non-overlapping circle (or bubble) packing algorithm: given radii, compute positions so no circles overlap. Options: circle packing (e.g. d3-pack–style or custom), or force-directed layout with a hard no-overlap constraint (collision detection so circles repel and never intersect). Acceptable: circles touching; small fixed gap (e.g. 2–4px) between circles for clarity. Not acceptable: any visual overlap.

2. **Total area = "your life" (bounded whole)**  
   The cluster should read as one bounded region, not separate circles in empty space. Do one or both: (a) Scale the packed layout so the cluster uses more of the card (e.g. fit the bounding box to ~80–90% of the width). (b) Optional soft container: add a very subtle boundary (e.g. light stroke or faint fill) around the full cluster so "your life" is one clear region. Keep it minimal so it doesn't dominate.

3. **Label truncation**  
   Prefer no truncation in the bubble: either shrink text to fit (min font size, e.g. 10–11px) or show the full label outside the circle (e.g. below or beside) for small bubbles. If truncation is unavoidable, use ellipsis and ensure tap shows full name (e.g. in life area detail).

4. **Copy and hierarchy**  
   Keep "Where you've been lately" as primary title and "Your continuity at a glance" as secondary subtitle.
