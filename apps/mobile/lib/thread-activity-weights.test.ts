import { describe, it, expect } from "vitest";
import {
  computeThreadCircles,
  scoreThread,
  computeAnchorScore,
  DEFAULT_CONFIG,
  type ThreadInput,
} from "./thread-activity-weights";

const NOW = new Date("2025-06-15T12:00:00Z");
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function daysAgo(n: number): Date {
  return new Date(NOW.getTime() - n * MS_PER_DAY);
}

// ---------------------------------------------------------------------------
// scoreThread
// ---------------------------------------------------------------------------

describe("scoreThread", () => {
  it("returns 0 for empty touchpoints", () => {
    expect(scoreThread([], NOW, DEFAULT_CONFIG)).toBe(0);
  });

  it("returns ~1.0 for a touchpoint from right now", () => {
    expect(scoreThread([NOW], NOW, DEFAULT_CONFIG)).toBeCloseTo(1.0, 5);
  });

  it("returns 0.5 for a touchpoint exactly one half-life ago", () => {
    const score = scoreThread([daysAgo(DEFAULT_CONFIG.halfLifeDays)], NOW, DEFAULT_CONFIG);
    expect(score).toBeCloseTo(0.5, 5);
  });

  it("returns 0.25 for a touchpoint two half-lives ago", () => {
    const score = scoreThread(
      [daysAgo(DEFAULT_CONFIG.halfLifeDays * 2)],
      NOW,
      DEFAULT_CONFIG,
    );
    expect(score).toBeCloseTo(0.25, 5);
  });

  it("sums multiple touchpoints", () => {
    const score = scoreThread(
      [NOW, daysAgo(DEFAULT_CONFIG.halfLifeDays)],
      NOW,
      DEFAULT_CONFIG,
    );
    expect(score).toBeCloseTo(1.5, 5);
  });

  it("ignores touchpoints older than cutoff", () => {
    expect(
      scoreThread([daysAgo(DEFAULT_CONFIG.cutoffDays + 1)], NOW, DEFAULT_CONFIG),
    ).toBe(0);
  });

  it("ignores future touchpoints (daysAgo < 0)", () => {
    const future = new Date(NOW.getTime() + MS_PER_DAY);
    expect(scoreThread([future], NOW, DEFAULT_CONFIG)).toBe(0);
  });

  it("shorter half-life decays faster", () => {
    const tp = [daysAgo(14)];
    const fast = scoreThread(tp, NOW, { halfLifeDays: 7, cutoffDays: 90 });
    const slow = scoreThread(tp, NOW, { halfLifeDays: 28, cutoffDays: 90 });
    expect(fast).toBeLessThan(slow);
  });
});

// ---------------------------------------------------------------------------
// computeAnchorScore
// ---------------------------------------------------------------------------

describe("computeAnchorScore", () => {
  it("returns a positive value", () => {
    expect(computeAnchorScore(DEFAULT_CONFIG)).toBeGreaterThan(0);
  });

  it("scales linearly with anchorRate", () => {
    const half = computeAnchorScore({ ...DEFAULT_CONFIG, anchorRate: 0.25 });
    const full = computeAnchorScore({ ...DEFAULT_CONFIG, anchorRate: 0.5 });
    expect(full / half).toBeCloseTo(2.0, 5);
  });

  it("increases with longer half-life (more days contribute meaningfully)", () => {
    const short = computeAnchorScore({ ...DEFAULT_CONFIG, halfLifeDays: 7 });
    const long = computeAnchorScore({ ...DEFAULT_CONFIG, halfLifeDays: 30 });
    expect(long).toBeGreaterThan(short);
  });
});

// ---------------------------------------------------------------------------
// computeThreadCircles — structural
// ---------------------------------------------------------------------------

describe("computeThreadCircles", () => {
  it("returns empty array for no threads", () => {
    expect(computeThreadCircles([], NOW)).toEqual([]);
  });

  it("returns one result per thread with correct ids", () => {
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [] },
        { id: "b", touchpoints: [NOW] },
      ],
      NOW,
    );
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("a");
    expect(result[1].id).toBe("b");
  });

  it("includes score and blended in output", () => {
    const result = computeThreadCircles([{ id: "a", touchpoints: [NOW] }], NOW);
    expect(result[0]).toHaveProperty("score");
    expect(result[0]).toHaveProperty("blended");
    expect(result[0].score).toBeGreaterThan(0);
    expect(result[0].blended).toBeGreaterThan(0);
    expect(result[0].blended).toBeLessThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// computeThreadCircles — sizing behavior
// ---------------------------------------------------------------------------

describe("circle sizing", () => {
  it("zero-touchpoint thread gets MIN_RADIUS", () => {
    const [circle] = computeThreadCircles([{ id: "a", touchpoints: [] }], NOW);
    expect(circle.radius).toBe(DEFAULT_CONFIG.minRadius);
  });

  it("all-zero threads all get MIN_RADIUS", () => {
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [] },
        { id: "b", touchpoints: [] },
        { id: "c", touchpoints: [] },
      ],
      NOW,
    );
    for (const c of result) {
      expect(c.radius).toBe(DEFAULT_CONFIG.minRadius);
    }
  });

  it("identical threads get identical radii", () => {
    const tp = [daysAgo(3)];
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [...tp] },
        { id: "b", touchpoints: [...tp] },
      ],
      NOW,
    );
    expect(result[0].radius).toBe(result[1].radius);
  });

  it("more touchpoints → larger circle", () => {
    const result = computeThreadCircles(
      [
        {
          id: "active",
          touchpoints: [daysAgo(1), daysAgo(2), daysAgo(3), daysAgo(4), daysAgo(5)],
        },
        { id: "quiet", touchpoints: [daysAgo(5)] },
      ],
      NOW,
    );
    expect(result[0].radius).toBeGreaterThan(result[1].radius);
  });

  it("more recent touchpoints → larger circle (same count)", () => {
    const result = computeThreadCircles(
      [
        { id: "recent", touchpoints: [daysAgo(1)] },
        { id: "old", touchpoints: [daysAgo(60)] },
      ],
      NOW,
    );
    expect(result[0].radius).toBeGreaterThan(result[1].radius);
  });

  it("highly active thread approaches MAX_RADIUS without exceeding it", () => {
    const touchpoints = Array.from({ length: 90 }, (_, i) => daysAgo(i));
    const [circle] = computeThreadCircles(
      [{ id: "hyper", touchpoints }],
      NOW,
    );
    expect(circle.radius).toBeLessThanOrEqual(DEFAULT_CONFIG.maxRadius);
    expect(circle.radius).toBeGreaterThan(DEFAULT_CONFIG.maxRadius * 0.7);
  });

  it("two threads with one old touchpoint each get modest (not max) circles", () => {
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [daysAgo(30)] },
        { id: "b", touchpoints: [daysAgo(30)] },
      ],
      NOW,
    );
    for (const c of result) {
      expect(c.radius).toBeLessThan(DEFAULT_CONFIG.maxRadius * 0.75);
      expect(c.radius).toBeGreaterThan(DEFAULT_CONFIG.minRadius);
    }
  });
});

// ---------------------------------------------------------------------------
// computeThreadCircles — config levers
// ---------------------------------------------------------------------------

describe("config levers", () => {
  it("maxRadius override scales output up", () => {
    const tp = [daysAgo(1)];
    const small = computeThreadCircles([{ id: "a", touchpoints: tp }], NOW, {
      maxRadius: 40,
    });
    const big = computeThreadCircles([{ id: "a", touchpoints: tp }], NOW, {
      maxRadius: 120,
    });
    expect(big[0].radius).toBeGreaterThan(small[0].radius);
  });

  it("minRadius override raises the floor", () => {
    const result = computeThreadCircles([{ id: "a", touchpoints: [] }], NOW, {
      minRadius: 40,
    });
    expect(result[0].radius).toBe(40);
  });

  it("spread=1 produces wider radius gap than spread=0.3", () => {
    const threads: ThreadInput[] = [
      { id: "active", touchpoints: Array.from({ length: 20 }, (_, i) => daysAgo(i)) },
      { id: "quiet", touchpoints: [daysAgo(30)] },
    ];
    const linear = computeThreadCircles(threads, NOW, { spread: 1.0 });
    const compressed = computeThreadCircles(threads, NOW, { spread: 0.3 });

    const linearGap = linear[0].radius - linear[1].radius;
    const compressedGap = compressed[0].radius - compressed[1].radius;
    expect(linearGap).toBeGreaterThan(compressedGap);
  });

  it("relativeWeight=1 makes most-active thread hit near MAX_RADIUS even with low activity", () => {
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [daysAgo(20)] },
        { id: "b", touchpoints: [] },
      ],
      NOW,
      { relativeWeight: 1.0 },
    );
    expect(result[0].radius).toBeGreaterThan(DEFAULT_CONFIG.maxRadius * 0.85);
  });

  it("relativeWeight=0 (pure absolute) keeps low-activity threads small", () => {
    const result = computeThreadCircles(
      [
        { id: "a", touchpoints: [daysAgo(20)] },
        { id: "b", touchpoints: [] },
      ],
      NOW,
      { relativeWeight: 0.0 },
    );
    const midpoint = (DEFAULT_CONFIG.minRadius + DEFAULT_CONFIG.maxRadius) / 2;
    expect(result[0].radius).toBeLessThan(midpoint);
  });

  it("shorter halfLifeDays increases recency bias", () => {
    const threads: ThreadInput[] = [
      { id: "recent", touchpoints: [daysAgo(1)] },
      { id: "old", touchpoints: [daysAgo(30)] },
    ];
    const recencyBiased = computeThreadCircles(threads, NOW, { halfLifeDays: 5 });
    const countBiased = computeThreadCircles(threads, NOW, { halfLifeDays: 60 });

    const recencyGap = recencyBiased[0].radius - recencyBiased[1].radius;
    const countGap = countBiased[0].radius - countBiased[1].radius;
    expect(recencyGap).toBeGreaterThan(countGap);
  });
});
