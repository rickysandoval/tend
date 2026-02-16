import { describe, expect, it } from "vitest";
import {
  lifeAreaGroupsToWeights,
  weightFromDaysSinceTouch,
  daysSince,
  MIN_WEIGHT,
  FORMULA_RECENCY,
  FORMULA_INVERSE_DECAY,
} from "./weight-from-life-areas";
import type { LifeAreaGroup } from "./life-areas";
import { LifeAreaColors } from "@/constants/Colors";

function makeGroup(overrides: Partial<LifeAreaGroup> & { name: string }): LifeAreaGroup {
  const color = LifeAreaColors[0];
  return {
    id: "area-1",
    color,
    activities: [],
    activityCount: 0,
    lastTouchedAt: undefined,
    isUncategorized: false,
    ...overrides,
  };
}

describe("daysSince", () => {
  it("returns 0 for today (same UTC day)", () => {
    const now = new Date("2026-02-15T12:00:00Z");
    expect(daysSince("2026-02-15T08:00:00Z", now)).toBe(0);
  });

  it("returns 1 for yesterday", () => {
    const now = new Date("2026-02-15T12:00:00Z");
    expect(daysSince("2026-02-14T12:00:00Z", now)).toBe(1);
  });

  it("returns 7 for one week ago", () => {
    const now = new Date("2026-02-15T12:00:00Z");
    expect(daysSince("2026-02-08T12:00:00Z", now)).toBe(7);
  });

  it("floors fractional days", () => {
    const now = new Date("2026-02-15T23:59:00Z");
    expect(daysSince("2026-02-15T00:00:00Z", now)).toBe(0);
  });

  it("never returns negative", () => {
    const now = new Date("2026-02-15T12:00:00Z");
    expect(daysSince("2026-02-16T12:00:00Z", now)).toBe(0);
  });
});

describe("weightFromDaysSinceTouch", () => {
  describe("recency formula", () => {
    it("returns 8 for today (0 days)", () => {
      expect(weightFromDaysSinceTouch(0, FORMULA_RECENCY)).toBe(8);
    });

    it("returns 7 for 1 day ago", () => {
      expect(weightFromDaysSinceTouch(1, FORMULA_RECENCY)).toBe(7);
    });

    it("returns 1 for 7 days ago", () => {
      expect(weightFromDaysSinceTouch(7, FORMULA_RECENCY)).toBe(1);
    });

    it("returns MIN_WEIGHT for 8+ days ago", () => {
      expect(weightFromDaysSinceTouch(8, FORMULA_RECENCY)).toBe(MIN_WEIGHT);
      expect(weightFromDaysSinceTouch(30, FORMULA_RECENCY)).toBe(MIN_WEIGHT);
    });

    it("returns MIN_WEIGHT when days is undefined (never touched)", () => {
      expect(weightFromDaysSinceTouch(undefined, FORMULA_RECENCY)).toBe(MIN_WEIGHT);
    });

    it("uses custom minWeight when provided", () => {
      expect(weightFromDaysSinceTouch(100, FORMULA_RECENCY, 0.5)).toBe(0.5);
    });
  });

  describe("inverse-decay formula", () => {
    it("returns 1 for today (0 days)", () => {
      expect(weightFromDaysSinceTouch(0, FORMULA_INVERSE_DECAY)).toBe(1);
    });

    it("returns ~0.5 for 1 day ago", () => {
      expect(weightFromDaysSinceTouch(1, FORMULA_INVERSE_DECAY)).toBe(0.5);
    });

    it("returns at least MIN_WEIGHT for 7 days ago (1/8 is below minimum)", () => {
      const w = weightFromDaysSinceTouch(7, FORMULA_INVERSE_DECAY);
      expect(w).toBe(MIN_WEIGHT); // 1/8 = 0.125 < MIN_WEIGHT, so clamped
    });

    it("never goes below MIN_WEIGHT", () => {
      expect(weightFromDaysSinceTouch(100, FORMULA_INVERSE_DECAY)).toBe(MIN_WEIGHT);
    });

    it("returns MIN_WEIGHT when days is undefined (never touched)", () => {
      expect(weightFromDaysSinceTouch(undefined, FORMULA_INVERSE_DECAY)).toBe(MIN_WEIGHT);
    });
  });
});

describe("lifeAreaGroupsToWeights", () => {
  it("returns one entry per group with id, name, color, weight", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "a1", name: "Health", lastTouchedAt: "2026-02-15T00:00:00Z" }),
      makeGroup({ id: "a2", name: "Music", lastTouchedAt: "2026-02-10T00:00:00Z" }),
    ];
    const now = new Date("2026-02-15T12:00:00Z");
    const result = lifeAreaGroupsToWeights(groups, { now });
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: "a1", name: "Health", weight: 8 });
    expect(result[1]).toMatchObject({ id: "a2", name: "Music" });
    expect(result[1].weight).toBeGreaterThan(MIN_WEIGHT);
    expect(result[1].weight).toBeLessThan(8);
  });

  it("is monotonic: more recent → larger weight", () => {
    const base = "2026-02-15T12:00:00Z";
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "old", name: "Old", lastTouchedAt: "2026-02-01T00:00:00Z" }),
      makeGroup({ id: "mid", name: "Mid", lastTouchedAt: "2026-02-10T00:00:00Z" }),
      makeGroup({ id: "new", name: "New", lastTouchedAt: base }),
    ];
    const now = new Date(base);
    const result = lifeAreaGroupsToWeights(groups, { now });
    expect(result[0].weight).toBeLessThanOrEqual(result[1].weight);
    expect(result[1].weight).toBeLessThanOrEqual(result[2].weight);
    expect(result[2].weight).toBeGreaterThan(result[0].weight);
  });

  it("assigns MIN_WEIGHT to groups with no lastTouchedAt", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "never", name: "Never", lastTouchedAt: undefined }),
    ];
    const result = lifeAreaGroupsToWeights(groups);
    expect(result[0].weight).toBe(MIN_WEIGHT);
  });

  it("preserves order of input groups", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "first", name: "First" }),
      makeGroup({ id: "second", name: "Second" }),
    ];
    const result = lifeAreaGroupsToWeights(groups);
    expect(result[0].name).toBe("First");
    expect(result[1].name).toBe("Second");
  });

  it("returns empty array for empty groups", () => {
    expect(lifeAreaGroupsToWeights([])).toEqual([]);
  });

  it("uses inverse-decay when formula option is set", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "a", name: "A", lastTouchedAt: "2026-02-15T00:00:00Z" }),
    ];
    const now = new Date("2026-02-15T12:00:00Z");
    const recency = lifeAreaGroupsToWeights(groups, { formula: FORMULA_RECENCY, now });
    const inverse = lifeAreaGroupsToWeights(groups, { formula: FORMULA_INVERSE_DECAY, now });
    expect(recency[0].weight).toBe(8);
    expect(inverse[0].weight).toBe(1);
  });
});
