export interface ThreadActivityConfig {
  /** How many days until a touchpoint's contribution halves. Low = recency-biased, high = count-biased. */
  halfLifeDays: number;
  /** Touchpoints older than this are ignored entirely. */
  cutoffDays: number;
  /** Power exponent to compress dynamic range. 1 = linear, lower = more compressed (0, 1]. */
  spread: number;
  /** Touchpoints-per-day that represents "fully active". Used as the absolute reference point. */
  anchorRate: number;
  /** Blend between absolute (0) and relative (1) sizing. */
  relativeWeight: number;
  /** Minimum circle radius in px (floor for zero-activity threads). */
  minRadius: number;
  /** Maximum circle radius in px (ceiling). */
  maxRadius: number;
}

export const DEFAULT_CONFIG: ThreadActivityConfig = {
  halfLifeDays: 14,
  cutoffDays: 90,
  spread: 0.5,
  anchorRate: 0.5,
  relativeWeight: 0.3,
  minRadius: 24,
  maxRadius: 80,
};

export interface ThreadInput {
  id: string;
  touchpoints: Date[];
}

export interface ThreadCircle {
  id: string;
  radius: number;
  score: number;
  blended: number;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// ---------------------------------------------------------------------------
// Phase 1 — Score each thread
// ---------------------------------------------------------------------------

/**
 * Compute a recency-weighted activity score. Each touchpoint within the cutoff
 * window contributes `2^(-daysAgo / halfLife)`: ~1.0 for today, 0.5 at one
 * half-life ago, 0.25 at two, etc. The sum naturally rewards both volume and
 * recency.
 */
export function scoreThread(
  touchpoints: Date[],
  now: Date,
  config: Pick<ThreadActivityConfig, "halfLifeDays" | "cutoffDays">,
): number {
  const nowMs = now.getTime();
  let score = 0;

  for (const tp of touchpoints) {
    const daysAgo = (nowMs - tp.getTime()) / MS_PER_DAY;
    if (daysAgo < 0 || daysAgo > config.cutoffDays) continue;
    score += 2 ** (-daysAgo / config.halfLifeDays);
  }

  return score;
}

// ---------------------------------------------------------------------------
// Phase 3 — Anchor (absolute reference for "fully active")
// ---------------------------------------------------------------------------

/**
 * Simulate `anchorRate` touchpoints per day over the full cutoff window and
 * return the resulting score. This is the reference value that "100% active"
 * maps to.
 */
export function computeAnchorScore(
  config: Pick<
    ThreadActivityConfig,
    "halfLifeDays" | "cutoffDays" | "anchorRate"
  >,
): number {
  let anchor = 0;
  for (let d = 0; d <= config.cutoffDays; d++) {
    anchor += config.anchorRate * 2 ** (-d / config.halfLifeDays);
  }
  return anchor;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export function computeThreadCircles(
  threads: ThreadInput[],
  now: Date = new Date(),
  overrides: Partial<ThreadActivityConfig> = {},
): ThreadCircle[] {
  const cfg: ThreadActivityConfig = { ...DEFAULT_CONFIG, ...overrides };

  if (threads.length === 0) return [];

  // Phase 1 — score
  const scores = threads.map((t) => scoreThread(t.touchpoints, now, cfg));

  // Phase 2 — compress
  const compressed = scores.map((s) => s ** cfg.spread);

  // Phase 3 — anchor
  const anchorCompressed = computeAnchorScore(cfg) ** cfg.spread;

  // Phase 4 — blend absolute + relative
  const maxCompressed = Math.max(...compressed, 1e-9);

  const blended = compressed.map((c) => {
    const absoluteFraction = Math.min(c / anchorCompressed, 1.0);
    const relativeFraction = c / maxCompressed;
    return (
      absoluteFraction * (1 - cfg.relativeWeight) +
      relativeFraction * cfg.relativeWeight
    );
  });

  // Phase 5 — map to radius via area (perceptually correct)
  const minArea = Math.PI * cfg.minRadius ** 2;
  const maxArea = Math.PI * cfg.maxRadius ** 2;

  return threads.map((thread, i) => {
    const area = minArea + (maxArea - minArea) * blended[i];
    const radius = Math.sqrt(area / Math.PI);

    return {
      id: thread.id,
      radius: Math.round(radius * 100) / 100,
      score: Math.round(scores[i] * 1000) / 1000,
      blended: Math.round(blended[i] * 1000) / 1000,
    };
  });
}
