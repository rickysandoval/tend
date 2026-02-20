/**
 * Circle packing that preserves absolute radii.
 *
 * Places circles without overlap, centered at the centroid, but NEVER rescales
 * the output. Input radii === output radii, guaranteed. Designed for
 * visualizations that need consistent physical sizing across different data sets.
 */

export interface PackedCircle {
  x: number;
  y: number;
  r: number;
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

function circleIntersections(
  x1: number, y1: number, R1: number,
  x2: number, y2: number, R2: number,
): { x: number; y: number }[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= 1e-10 || d > R1 + R2 || d < Math.abs(R1 - R2)) return [];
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

function overlapsAny(
  x: number, y: number, pr: number,
  placed: { x: number; y: number; pr: number }[],
): boolean {
  for (const c of placed) {
    if (dist(x, y, c.x, c.y) < c.pr + pr - 1e-6) return true;
  }
  return false;
}

/**
 * Pack circles at their exact input radii. No normalization or rescaling.
 * @param radii - circle radii (output radii will match these exactly)
 * @param gap - minimum gap between circle edges (default 0)
 */
export function packAbsolute(radii: number[], gap: number = 0): PackedCircle[] {
  if (radii.length === 0) return [];
  if (radii.length === 1) return [{ x: 0, y: 0, r: radii[0] }];

  const indices = radii.map((_, i) => i).sort((a, b) => radii[b] - radii[a]);
  const result: PackedCircle[] = new Array(radii.length);
  const placed: { x: number; y: number; pr: number }[] = [];

  for (let step = 0; step < indices.length; step++) {
    const idx = indices[step];
    const r = radii[idx];
    const pr = r + gap;

    if (step === 0) {
      result[idx] = { x: 0, y: 0, r };
      placed.push({ x: 0, y: 0, pr });
      continue;
    }

    if (step === 1) {
      const p0 = placed[0];
      const x = p0.x + p0.pr + pr;
      result[idx] = { x, y: 0, r };
      placed.push({ x, y: 0, pr });
      continue;
    }

    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const pts = circleIntersections(
          placed[i].x, placed[i].y, placed[i].pr + pr,
          placed[j].x, placed[j].y, placed[j].pr + pr,
        );
        for (const p of pts) {
          if (!overlapsAny(p.x, p.y, pr, placed)) {
            const d = p.x * p.x + p.y * p.y;
            if (d < bestDist) {
              bestDist = d;
              best = p;
            }
          }
        }
      }
    }

    if (!best) {
      for (const c of placed) {
        for (let k = 0; k < 48; k++) {
          const angle = (2 * Math.PI * k) / 48;
          const x = c.x + (c.pr + pr) * Math.cos(angle);
          const y = c.y + (c.pr + pr) * Math.sin(angle);
          if (!overlapsAny(x, y, pr, placed)) {
            const d = x * x + y * y;
            if (d < bestDist) {
              bestDist = d;
              best = { x, y };
            }
          }
        }
      }
    }

    if (!best) {
      const c = placed[0];
      best = { x: c.x + (c.pr + pr) * 1.1, y: c.y };
    }

    result[idx] = { x: best.x, y: best.y, r };
    placed.push({ x: best.x, y: best.y, pr });
  }

  // Repulsion pass
  const copies = result.map((c) => ({ ...c }));
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    for (let i = 0; i < copies.length; i++) {
      for (let j = i + 1; j < copies.length; j++) {
        const a = copies[i];
        const b = copies[j];
        const d = dist(a.x, a.y, b.x, b.y);
        const want = a.r + b.r + gap;
        if (d < want && d > 1e-10) {
          const nx = (b.x - a.x) / d;
          const ny = (b.y - a.y) / d;
          const push = (want - d) / 2;
          copies[i] = { x: a.x - nx * push, y: a.y - ny * push, r: a.r };
          copies[j] = { x: b.x + nx * push, y: b.y + ny * push, r: b.r };
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  // Re-center at bounding-box midpoint (accounts for circle radii so
  // overflow is balanced equally on all sides of the viewBox center).
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of copies) {
    minX = Math.min(minX, c.x - c.r);
    maxX = Math.max(maxX, c.x + c.r);
    minY = Math.min(minY, c.y - c.r);
    maxY = Math.max(maxY, c.y + c.r);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return copies.map((c) => ({ x: c.x - cx, y: c.y - cy, r: c.r }));
}
