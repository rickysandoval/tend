import { describe, expect, it } from "vitest";
import type { Activity } from "@tldr/domain";
import {
  getLifeAreaColor,
  groupActivitiesByLifeArea,
  getUniqueLifeAreas,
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
    // Not guaranteed for any two names, but with 8 colors and these specific
    // strings we can assert at least some variety exists
    const names = ["Music", "Health", "Projects", "Family", "Art", "Cooking"];
    const colors = new Set(names.map((n) => getLifeAreaColor(n).accent));
    expect(colors.size).toBeGreaterThan(1);
  });
});

// ─── groupActivitiesByLifeArea ────────────────────

describe("groupActivitiesByLifeArea", () => {
  it("returns empty array for empty input", () => {
    expect(groupActivitiesByLifeArea([])).toEqual([]);
  });

  it("groups activities by category", () => {
    const activities = [
      makeActivity({ id: "1", category: "Music" }),
      makeActivity({ id: "2", category: "Music" }),
      makeActivity({ id: "3", category: "Health" }),
    ];

    const areas = groupActivitiesByLifeArea(activities);
    const names = areas.map((a) => a.name);

    expect(names).toContain("Music");
    expect(names).toContain("Health");

    const music = areas.find((a) => a.name === "Music")!;
    expect(music.activityCount).toBe(2);
    expect(music.activities.map((a) => a.id)).toEqual(["1", "2"]);
  });

  it("puts uncategorized activities under 'Other'", () => {
    const activities = [
      makeActivity({ id: "1", category: undefined }),
      makeActivity({ id: "2", category: "" }),
      makeActivity({ id: "3", category: "  " }),
      makeActivity({ id: "4", category: "Music" }),
    ];

    const areas = groupActivitiesByLifeArea(activities);
    const other = areas.find((a) => a.name === UNCATEGORIZED_AREA_NAME)!;

    expect(other).toBeDefined();
    expect(other.activityCount).toBe(3);
    expect(other.isUncategorized).toBe(true);
  });

  it("sorts alphabetically with 'Other' last", () => {
    const activities = [
      makeActivity({ id: "1", category: "Zzz" }),
      makeActivity({ id: "2", category: undefined }),
      makeActivity({ id: "3", category: "Art" }),
      makeActivity({ id: "4", category: "Music" }),
    ];

    const areas = groupActivitiesByLifeArea(activities);
    const names = areas.map((a) => a.name);

    expect(names).toEqual(["Art", "Music", "Zzz", UNCATEGORIZED_AREA_NAME]);
  });

  it("computes lastTouchedAt as the most recent across area activities", () => {
    const activities = [
      makeActivity({
        id: "1",
        category: "Music",
        lastTouchedAt: "2026-02-01T00:00:00Z",
      }),
      makeActivity({
        id: "2",
        category: "Music",
        lastTouchedAt: "2026-02-10T00:00:00Z",
      }),
      makeActivity({
        id: "3",
        category: "Music",
        lastTouchedAt: undefined,
      }),
    ];

    const areas = groupActivitiesByLifeArea(activities);
    const music = areas.find((a) => a.name === "Music")!;

    expect(music.lastTouchedAt).toBe("2026-02-10T00:00:00Z");
  });

  it("returns undefined lastTouchedAt when no activities have been touched", () => {
    const activities = [
      makeActivity({ id: "1", category: "Music", lastTouchedAt: undefined }),
    ];

    const areas = groupActivitiesByLifeArea(activities);
    expect(areas[0].lastTouchedAt).toBeUndefined();
  });

  it("assigns 'Other' the first palette color (stable default)", () => {
    const activities = [makeActivity({ id: "1", category: undefined })];
    const areas = groupActivitiesByLifeArea(activities);
    const other = areas.find((a) => a.isUncategorized)!;

    expect(other.color).toBe(LifeAreaColors[0]);
  });
});

// ─── getUniqueLifeAreas ───────────────────────────

describe("getUniqueLifeAreas", () => {
  it("returns empty array for empty input", () => {
    expect(getUniqueLifeAreas([])).toEqual([]);
  });

  it("returns unique, sorted category names", () => {
    const activities = [
      makeActivity({ category: "Music" }),
      makeActivity({ category: "Health" }),
      makeActivity({ category: "Music" }),
      makeActivity({ category: "Art" }),
    ];

    expect(getUniqueLifeAreas(activities)).toEqual(["Art", "Health", "Music"]);
  });

  it("excludes empty/whitespace-only categories", () => {
    const activities = [
      makeActivity({ category: undefined }),
      makeActivity({ category: "" }),
      makeActivity({ category: "  " }),
      makeActivity({ category: "Music" }),
    ];

    expect(getUniqueLifeAreas(activities)).toEqual(["Music"]);
  });

  it("trims category names", () => {
    const activities = [
      makeActivity({ category: "  Music  " }),
      makeActivity({ category: "Music" }),
    ];

    expect(getUniqueLifeAreas(activities)).toEqual(["Music"]);
  });
});
