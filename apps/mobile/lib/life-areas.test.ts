import { describe, expect, it } from "vitest";
import type { LifeArea } from "@tldr/domain";
import type { Activity } from "@/lib/api/types";
import {
  getLifeAreaColor,
  resolveLifeAreaColor,
  groupActivitiesByLifeArea,
  UNCATEGORIZED_AREA_NAME,
} from "./life-areas";
import { LifeAreaColors } from "@/constants/Colors";

// ─── Test Helpers ─────────────────────────────────

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: "test-id",
    userId: "user-1",
    name: "Test Activity",
    state: "active",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeLifeArea(overrides: Partial<LifeArea> = {}): LifeArea {
  return {
    id: "area-1",
    userId: "user-1",
    name: "Music",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

// ─── getLifeAreaColor ─────────────────────────────

describe("getLifeAreaColor", () => {
  it("returns a color from the palette", () => {
    const color = getLifeAreaColor("Music");
    expect(LifeAreaColors).toContainEqual(color);
  });

  it("is deterministic — same name always returns same color", () => {
    const first = getLifeAreaColor("Music");
    const second = getLifeAreaColor("Music");
    expect(first).toBe(second);
  });

  it("is case-insensitive", () => {
    expect(getLifeAreaColor("Music")).toBe(getLifeAreaColor("music"));
    expect(getLifeAreaColor("HEALTH")).toBe(getLifeAreaColor("health"));
  });

  it("trims whitespace", () => {
    expect(getLifeAreaColor("  Music  ")).toBe(getLifeAreaColor("Music"));
  });

  it("different names can map to different colors", () => {
    const names = ["Music", "Health", "Projects", "Family", "Art", "Cooking"];
    const colors = new Set(names.map((n) => getLifeAreaColor(n).accent));
    expect(colors.size).toBeGreaterThan(1);
  });
});

// ─── resolveLifeAreaColor ─────────────────────────

describe("resolveLifeAreaColor", () => {
  it("returns stored color when it matches palette", () => {
    const area = makeLifeArea({ color: "ocean" });
    const result = resolveLifeAreaColor(area);
    expect("name" in result && result.name).toBe("ocean");
    expect(result.accent).toBe(LifeAreaColors.find((c) => c.name === "ocean")!.accent);
  });

  it("returns accent and tint when stored color is hex", () => {
    const area = makeLifeArea({ color: "#B85A3D" });
    const result = resolveLifeAreaColor(area);
    expect(result.accent).toBe("#B85A3D");
    expect(result.tint).toBeDefined();
    expect(typeof result.tint).toBe("string");
    expect(result.tint).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect("name" in result).toBe(false);
  });

  it("falls back to hash-based color when stored color is not in palette", () => {
    const area = makeLifeArea({ color: "nonexistent", name: "Music" });
    const result = resolveLifeAreaColor(area);
    expect(LifeAreaColors).toContainEqual(result);
  });

  it("falls back to hash-based color when no color is stored", () => {
    const area = makeLifeArea({ color: undefined, name: "Music" });
    const result = resolveLifeAreaColor(area);
    expect(result).toBe(getLifeAreaColor("Music"));
  });

  it("returns default color for undefined area", () => {
    const result = resolveLifeAreaColor(undefined);
    expect(result).toBe(LifeAreaColors[0]);
  });
});

// ─── groupActivitiesByLifeArea ────────────────────

describe("groupActivitiesByLifeArea", () => {
  it("returns empty array for empty input", () => {
    expect(groupActivitiesByLifeArea([])).toEqual([]);
  });

  it("groups activities by lifeAreaId", () => {
    const lifeAreas = [
      makeLifeArea({ id: "la-1", name: "Music", color: "ocean" }),
      makeLifeArea({ id: "la-2", name: "Health", color: "sage" }),
    ];
    const activities = [
      makeActivity({ id: "1", lifeAreaId: "la-1" }),
      makeActivity({ id: "2", lifeAreaId: "la-1" }),
      makeActivity({ id: "3", lifeAreaId: "la-2" }),
    ];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    const names = groups.map((g) => g.name);

    expect(names).toContain("Music");
    expect(names).toContain("Health");

    const music = groups.find((g) => g.name === "Music")!;
    expect(music.activityCount).toBe(2);
    expect(music.activities.map((a) => a.id)).toEqual(["1", "2"]);
    expect(music.id).toBe("la-1");
  });

  it("puts uncategorized activities under 'Other'", () => {
    const lifeAreas = [makeLifeArea({ id: "la-1", name: "Music" })];
    const activities = [
      makeActivity({ id: "1", lifeAreaId: undefined }),
      makeActivity({ id: "2", lifeAreaId: "la-1" }),
    ];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    const other = groups.find((g) => g.name === UNCATEGORIZED_AREA_NAME)!;

    expect(other).toBeDefined();
    expect(other.activityCount).toBe(1);
    expect(other.isUncategorized).toBe(true);
    expect(other.id).toBeNull();
  });

  it("sorts alphabetically with 'Other' last, respecting sortOrder", () => {
    const lifeAreas = [
      makeLifeArea({ id: "la-1", name: "Zzz", sortOrder: 2 }),
      makeLifeArea({ id: "la-2", name: "Art", sortOrder: 1 }),
      makeLifeArea({ id: "la-3", name: "Music" }),
    ];
    const activities = [
      makeActivity({ id: "1", lifeAreaId: "la-1" }),
      makeActivity({ id: "2", lifeAreaId: undefined }),
      makeActivity({ id: "3", lifeAreaId: "la-2" }),
      makeActivity({ id: "4", lifeAreaId: "la-3" }),
    ];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    const names = groups.map((g) => g.name);

    // sortOrder 1 (Art), sortOrder 2 (Zzz), no sortOrder (Music), then Other
    expect(names).toEqual(["Art", "Zzz", "Music", UNCATEGORIZED_AREA_NAME]);
  });

  it("computes lastTouchedAt as the most recent across area activities", () => {
    const lifeAreas = [makeLifeArea({ id: "la-1", name: "Music" })];
    const activities = [
      makeActivity({
        id: "1",
        lifeAreaId: "la-1",
        lastTouchedAt: "2026-02-01T00:00:00Z",
      }),
      makeActivity({
        id: "2",
        lifeAreaId: "la-1",
        lastTouchedAt: "2026-02-10T00:00:00Z",
      }),
      makeActivity({
        id: "3",
        lifeAreaId: "la-1",
        lastTouchedAt: undefined,
      }),
    ];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    const music = groups.find((g) => g.name === "Music")!;

    expect(music.lastTouchedAt).toBe("2026-02-10T00:00:00Z");
  });

  it("returns undefined lastTouchedAt when no activities have been touched", () => {
    const lifeAreas = [makeLifeArea({ id: "la-1", name: "Music" })];
    const activities = [
      makeActivity({ id: "1", lifeAreaId: "la-1", lastTouchedAt: undefined }),
    ];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    expect(groups[0].lastTouchedAt).toBeUndefined();
  });

  it("assigns 'Other' the first palette color (stable default)", () => {
    const activities = [makeActivity({ id: "1", lifeAreaId: undefined })];
    const groups = groupActivitiesByLifeArea(activities);
    const other = groups.find((g) => g.isUncategorized)!;

    expect(other.color.accent).toBe(LifeAreaColors[0].accent);
    expect(other.color.tint).toBe(LifeAreaColors[0].tint);
  });

  it("uses stored color from life area entity", () => {
    const lifeAreas = [makeLifeArea({ id: "la-1", name: "Music", color: "ocean" })];
    const activities = [makeActivity({ id: "1", lifeAreaId: "la-1" })];

    const groups = groupActivitiesByLifeArea(activities, lifeAreas);
    expect("name" in groups[0].color && groups[0].color.name).toBe("ocean");
  });
});
