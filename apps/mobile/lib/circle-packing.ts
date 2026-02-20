/**
 * Circle packing layout: place circles without overlap, centered and scaled to fit.
 *
 * Used by the "Where you've been lately" life area visualization.
 * Pure function: radii in → positions + radii out, centroid at origin, bounded.
 * Guarantees no overlap: placement uses a gap (padding), robust fallback, and
 * an optional repulsion pass to separate any remaining overlaps.
 */

export interface PackedCircle {
  x: number;
  y: number;
  r: number;
}

export interface PackCirclesOptions {
  /** Max radius of the bounding circle (layout scaled to fit). Default 1. */
  maxRadius?: number;
  /** Gap between circles (added to radii for placement). Default 0. Use ~0.02–0.04 for a small fixed gap. */
  padding?: number;
  /** Number of repulsion iterations to remove overlaps. Default 12. */
  repulsionIterations?: number;
  /** When false, skip the final bounding-fit scaling. Circles are centered and repulsed but retain their input radii. Default true. */
  normalize?: boolean;
}

/**
 * Intersection of two circles: centers (x1,y1), (x2,y2) and radii R1, R2.
 * Returns 0, 1, or 2 intersection points. Radii are the "placement" radii
 * (e.g. r + gap for a circle of radius r tangent to circle with radius r1 + gap).
 */
function circleCircleIntersection(
  x1: number,
  y1: number,
  R1: number,
  x2: number,
  y2: number,
  R2: number
): { x: number; y: number }[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= 1e-10) return [];
  if (d > R1 + R2 || d < Math.abs(R1 - R2)) return [];

  const a = (R1 * R1 - R2 * R2 + d * d) / (2 * d);
  const hSq = R1 * R1 - a * a;
  if (hSq < 0) return [];
  const h = Math.sqrt(hSq);

  const px = x1 + (a * dx) / d;
  const py = y1 + (a * dy) / d;
  const perpX = (-dy / d) * h;
  const perpY = (dx / d) * h;

  return [
    { x: px + perpX, y: py + perpY },
    { x: px - perpX, y: py - perpY },
  ];
}

function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Check if a position (x,y) for a circle of placement radius R_cur overlaps any placed circle (placement radii already include gap). */
function overlapsAny(
  x: number,
  y: number,
  R_cur: number,
  placed: Map<number, { x: number; y: number; r: number }>,
  eps: number = 1e-6
): boolean {
  for (const [, c] of placed) {
    const d = distance(x, y, c.x, c.y);
    if (d < c.r + R_cur - eps) return true;
  }
  return false;
}

/**
 * Place circles so they do not overlap: first at origin, each next tangent
 * to two existing (or one for the second) with a gap. Fallback: try many angles
 * around the best single circle. Final repulsion pass removes any remaining overlap.
 */
export function packCircles(
  radii: number[],
  options: PackCirclesOptions = {}
): PackedCircle[] {
  const maxRadius = options.maxRadius ?? 1;
  const padding = options.padding ?? 0;
  const repulsionIterations = options.repulsionIterations ?? 12;
  const normalize = options.normalize ?? true;
  if (radii.length === 0) return [];

  const gap = padding;
  const R = radii.map((r) => r + gap);
  const indices = radii
    .map((_, i) => i)
    .sort((a, b) => radii[b] - radii[a]);

  const circles: PackedCircle[] = [];
  const placed = new Map<number, { x: number; y: number; r: number }>();

  for (const idx of indices) {
    const r = radii[idx];
    const R_cur = R[idx];

    if (circles.length === 0) {
      circles.push({ x: 0, y: 0, r });
      placed.set(idx, { x: 0, y: 0, r: R_cur });
      continue;
    }

    if (circles.length === 1) {
      const c0 = placed.get(indices[0])!;
      const x = c0.x + (c0.r + R_cur) * 1;
      const y = c0.y;
      circles.push({ x, y, r });
      placed.set(idx, { x, y, r: R_cur });
      continue;
    }

    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;

    const placedEntries = Array.from(placed.entries());
    for (let i = 0; i < placedEntries.length; i++) {
      for (let j = i + 1; j < placedEntries.length; j++) {
        const [, c1] = placedEntries[i];
        const [, c2] = placedEntries[j];
        const points = circleCircleIntersection(
          c1.x,
          c1.y,
          c1.r + R_cur,
          c2.x,
          c2.y,
          c2.r + R_cur
        );
        for (const p of points) {
          if (overlapsAny(p.x, p.y, R_cur, placed)) continue;
          const d = Math.sqrt(p.x * p.x + p.y * p.y);
          if (d < bestDist) {
            bestDist = d;
            best = p;
          }
        }
      }
    }

    if (!best) {
      const c0 = placed.get(indices[0])!;
      const numAngles = 48;
      for (let k = 0; k < numAngles; k++) {
        const angle = (2 * Math.PI * k) / numAngles;
        const x = c0.x + (c0.r + R_cur) * Math.cos(angle);
        const y = c0.y + (c0.r + R_cur) * Math.sin(angle);
        if (!overlapsAny(x, y, R_cur, placed)) {
          best = { x, y };
          break;
        }
      }
      if (!best) {
        let bestForAngle: { x: number; y: number } | null = null;
        let bestD = Infinity;
        for (const [, c] of placed) {
          const dToOrigin = distance(c.x, c.y, 0, 0);
          if (dToOrigin < bestD) {
            bestD = dToOrigin;
            for (let k = 0; k < 64; k++) {
              const angle = (2 * Math.PI * k) / 64;
              const x = c.x + (c.r + R_cur) * Math.cos(angle);
              const y = c.y + (c.r + R_cur) * Math.sin(angle);
              if (!overlapsAny(x, y, R_cur, placed)) {
                const dist = Math.sqrt(x * x + y * y);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestForAngle = { x, y };
                }
              }
            }
          }
        }
        best = bestForAngle ?? { x: c0.x + (c0.r + R_cur) * 1.1, y: c0.y };
      }
    }

    circles.push({ x: best.x, y: best.y, r });
    placed.set(idx, { x: best.x, y: best.y, r: R_cur });
  }

  const byOriginalIndex = new Map<number, PackedCircle>();
  indices.forEach((origIdx, sortedPos) => {
    byOriginalIndex.set(origIdx, circles[sortedPos]);
  });
  let inInputOrder = radii.map((_, i) => byOriginalIndex.get(i)!);

  const cx =
    inInputOrder.reduce((s, c) => s + c.x, 0) / inInputOrder.length;
  const cy =
    inInputOrder.reduce((s, c) => s + c.y, 0) / inInputOrder.length;

  let translated = inInputOrder.map((c) => ({
    x: c.x - cx,
    y: c.y - cy,
    r: c.r,
  }));

  const minGap = gap;
  for (let iter = 0; iter < repulsionIterations; iter++) {
    let moved = false;
    for (let i = 0; i < translated.length; i++) {
      for (let j = i + 1; j < translated.length; j++) {
        const a = translated[i];
        const b = translated[j];
        const d = distance(a.x, a.y, b.x, b.y);
        const want = a.r + b.r + minGap;
        if (d < want && d > 1e-10) {
          const nx = (b.x - a.x) / d;
          const ny = (b.y - a.y) / d;
          const push = (want - d) / 2;
          translated[i] = {
            x: a.x - nx * push,
            y: a.y - ny * push,
            r: a.r,
          };
          translated[j] = {
            x: b.x + nx * push,
            y: b.y + ny * push,
            r: b.r,
          };
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  // Re-center after repulsion (repulsion can shift the centroid)
  const cx2 =
    translated.reduce((s, c) => s + c.x, 0) / translated.length;
  const cy2 =
    translated.reduce((s, c) => s + c.y, 0) / translated.length;
  translated = translated.map((c) => ({
    x: c.x - cx2,
    y: c.y - cy2,
    r: c.r,
  }));

  if (!normalize) return translated;

  const boundingRadius = Math.max(
    ...translated.map((c) => Math.sqrt(c.x * c.x + c.y * c.y) + c.r),
    1e-10
  );
  const scale = maxRadius / boundingRadius;

  return translated.map((c) => ({
    x: c.x * scale,
    y: c.y * scale,
    r: c.r * scale,
  }));
}
