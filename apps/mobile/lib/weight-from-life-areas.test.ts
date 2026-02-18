import { describe, expect, it } from "vitest";
import {
  lifeAreaGroupsToWeights,
  weightFromTouchpointTimestamps,
  daysSince,
  TOUCHPOINT_WEIGHT_WINDOW_DAYS,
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

describe("lifeAreaGroupsToWeights", () => {
  const now = new Date("2026-02-15T12:00:00Z");

  it("returns one entry per group with id, name, color, weight from touchpoints", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({
        id: "a1",
        name: "Health",
        activities: [{ id: "act-h1" }] as LifeAreaGroup["activities"],
        activityCount: 1,
      }),
      makeGroup({
        id: "a2",
        name: "Music",
        activities: [{ id: "act-m1" }] as LifeAreaGroup["activities"],
        activityCount: 1,
      }),
    ];
    const touchpoints = [
      { activityId: "act-h1", timestamp: "2026-02-15T00:00:00Z" },
      { activityId: "act-m1", timestamp: "2026-02-10T00:00:00Z" },
    ];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints, now });
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: "a1", name: "Health" });
    expect(result[1]).toMatchObject({ id: "a2", name: "Music" });
    expect(result[0].weight).toBeGreaterThan(result[1].weight);
  });

  it("is monotonic: more recent / more touchpoints → larger weight", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({
        id: "old",
        name: "Old",
        activities: [{ id: "act-o" }] as LifeAreaGroup["activities"],
      }),
      makeGroup({
        id: "mid",
        name: "Mid",
        activities: [{ id: "act-m" }] as LifeAreaGroup["activities"],
      }),
      makeGroup({
        id: "new",
        name: "New",
        activities: [{ id: "act-n" }] as LifeAreaGroup["activities"],
      }),
    ];
    const touchpoints = [
      { activityId: "act-o", timestamp: "2026-02-08T00:00:00Z" },
      { activityId: "act-m", timestamp: "2026-02-12T00:00:00Z" },
      { activityId: "act-n", timestamp: "2026-02-15T00:00:00Z" },
    ];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints, now });
    expect(result[0].weight).toBeLessThanOrEqual(result[1].weight);
    expect(result[1].weight).toBeLessThanOrEqual(result[2].weight);
  });

  it("assigns 0 to groups with no touchpoints in window", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({
        id: "quiet",
        name: "Quiet",
        activities: [{ id: "act-q" }] as LifeAreaGroup["activities"],
        activityCount: 1,
      }),
    ];
    const touchpoints = [{ activityId: "other-act", timestamp: "2026-02-15T00:00:00Z" }];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints, now });
    expect(result[0].weight).toBe(0);
  });

  it("assigns 0 to all groups when touchpoints is empty", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "a", name: "A", activities: [{ id: "act-a" }] as LifeAreaGroup["activities"] }),
    ];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints: [], now });
    expect(result[0].weight).toBe(0);
  });

  it("preserves order of input groups", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({ id: "first", name: "First", activities: [] }),
      makeGroup({ id: "second", name: "Second", activities: [] }),
    ];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints: [], now });
    expect(result[0].name).toBe("First");
    expect(result[1].name).toBe("Second");
  });

  it("returns empty array for empty groups", () => {
    expect(lifeAreaGroupsToWeights([], { touchpoints: [] })).toEqual([]);
  });

  it("weights by touchpoints in window; more recent and more touches → larger weight", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({
        id: "health",
        name: "Health",
        activities: [{ id: "act-h1" }] as LifeAreaGroup["activities"],
        activityCount: 1,
      }),
      makeGroup({
        id: "music",
        name: "Music",
        activities: [{ id: "act-m1" }, { id: "act-m2" }] as LifeAreaGroup["activities"],
        activityCount: 2,
      }),
    ];
    const touchpoints = [
      { activityId: "act-h1", timestamp: "2026-02-15T08:00:00Z" },
      { activityId: "act-m1", timestamp: "2026-02-15T09:00:00Z" },
      { activityId: "act-m2", timestamp: "2026-02-14T12:00:00Z" },
      { activityId: "act-m1", timestamp: "2026-02-10T12:00:00Z" },
    ];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints, now });
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Health");
    expect(result[1].name).toBe("Music");
    expect(result[1].weight).toBeGreaterThan(result[0].weight);
  });

  it("ignores touchpoints older than window", () => {
    const groups: LifeAreaGroup[] = [
      makeGroup({
        id: "a",
        name: "A",
        activities: [{ id: "act-a" }] as LifeAreaGroup["activities"],
        activityCount: 1,
      }),
    ];
    const old = new Date(now);
    old.setUTCDate(old.getUTCDate() - (TOUCHPOINT_WEIGHT_WINDOW_DAYS + 1));
    const touchpoints = [{ activityId: "act-a", timestamp: old.toISOString() }];
    const result = lifeAreaGroupsToWeights(groups, { touchpoints, now });
    expect(result[0].weight).toBe(0);
  });
});

describe("weightFromTouchpointTimestamps", () => {
  const now = new Date("2026-02-15T12:00:00Z");

  it("returns 0 when no timestamps", () => {
    expect(weightFromTouchpointTimestamps([], { now, windowDays: 14 })).toBe(0);
  });

  it("returns 0 when all timestamps are outside window", () => {
    const old = new Date(now);
    old.setUTCDate(old.getUTCDate() - 20);
    expect(
      weightFromTouchpointTimestamps([old.toISOString()], { now, windowDays: 14 })
    ).toBe(0);
  });

  it("sums inverse-decay contributions for touchpoints in window", () => {
    const timestamps = [
      "2026-02-15T08:00:00Z",
      "2026-02-14T12:00:00Z",
    ];
    const w = weightFromTouchpointTimestamps(timestamps, { now, windowDays: 14 });
    expect(w).toBeGreaterThan(0);
    expect(w).toBeCloseTo(1 / 1 + 1 / 2, 4);
  });

  it("more recent touchpoints contribute more", () => {
    const today = weightFromTouchpointTimestamps(
      ["2026-02-15T00:00:00Z"],
      { now, windowDays: 14 }
    );
    const weekAgo = weightFromTouchpointTimestamps(
      ["2026-02-08T12:00:00Z"],
      { now, windowDays: 14 }
    );
    expect(today).toBeGreaterThan(weekAgo);
  });
});
