import { describe, expect, it, vi, afterEach } from "vitest";
import type { Activity } from "@tldr/domain";
import {
  formatLastTouched,
  isGentlyInactive,
  categorizeActiveActivities,
} from "./activity-helpers";

// ─── Test Helpers ─────────────────────────────────

/** Build a minimal Activity for testing. */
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

// ─── formatLastTouched ────────────────────────────

describe("formatLastTouched", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 'No touchpoints yet' for undefined", () => {
    expect(formatLastTouched(undefined)).toBe("No touchpoints yet");
  });

  it("returns 'Today' for a touch earlier today", () => {
    // Pin "now" to 2026-02-11 at 3pm
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 15, 0, 0));

    expect(formatLastTouched("2026-02-11T08:00:00Z")).toBe("Today");
  });

  it("returns 'Yesterday' for a touch yesterday — even if < 24h ago", () => {
    // Pin "now" to 2026-02-11 at 8am — yesterday 11pm is only 9 hours ago
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 8, 0, 0));

    expect(formatLastTouched("2026-02-10T23:00:00")).toBe("Yesterday");
  });

  it("returns 'Yesterday' for a touch yesterday — even if > 24h ago", () => {
    // Pin "now" to 2026-02-11 at 11pm — yesterday 6am is 41 hours ago
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 23, 0, 0));

    expect(formatLastTouched("2026-02-10T06:00:00")).toBe("Yesterday");
  });

  it("does NOT say 'Today' for yesterday 11pm when now is today 1am", () => {
    // This was the original bug: < 24h elapsed but different calendar day
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 1, 0, 0));

    expect(formatLastTouched("2026-02-10T23:30:00")).toBe("Yesterday");
  });

  it("returns '3 days ago' for 3 days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 12, 0, 0));

    expect(formatLastTouched("2026-02-08T12:00:00")).toBe("3 days ago");
  });

  it("returns '1 week ago' for 7–13 days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 18, 12, 0, 0));

    expect(formatLastTouched("2026-02-08T12:00:00")).toBe("1 week ago");
  });

  it("returns '3 weeks ago' for 21 days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 4, 12, 0, 0));

    expect(formatLastTouched("2026-02-11T12:00:00")).toBe("3 weeks ago");
  });

  it("returns '1 month ago' for 30+ days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 15, 12, 0, 0));

    expect(formatLastTouched("2026-02-11T12:00:00")).toBe("1 month ago");
  });

  it("returns '3 months ago' for 90+ days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 11, 12, 0, 0));

    expect(formatLastTouched("2026-02-11T12:00:00")).toBe("4 months ago");
  });
});

// ─── isGentlyInactive ─────────────────────────────

describe("isGentlyInactive", () => {
  const now = new Date("2026-02-11T12:00:00Z");

  it("returns false when gentleIntervalDays is undefined (No nudges)", () => {
    const activity = makeActivity({ lastTouchedAt: undefined });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("returns false when gentleIntervalDays is null (No nudges)", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-01-01T00:00:00Z",
      gentleIntervalDays: undefined, // null from API coerces to undefined
    });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("uses createdAt as baseline when lastTouchedAt is undefined", () => {
    // Created 3 days ago, interval 7 → not quiet yet
    const activity = makeActivity({
      lastTouchedAt: undefined,
      createdAt: "2026-02-08T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("returns true when createdAt exceeds interval and no touchpoints", () => {
    // Created 10 days ago, interval 7, no touchpoints → quiet
    const activity = makeActivity({
      lastTouchedAt: undefined,
      createdAt: "2026-02-01T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(true);
  });

  it("returns false when touched within explicit interval", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-02-06T12:00:00Z", // 5 days ago
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("returns true when touched beyond explicit interval", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-02-01T12:00:00Z", // 10 days ago
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(true);
  });

  it("respects custom gentleIntervalDays", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-02-06T12:00:00Z", // 5 days ago
      gentleIntervalDays: 3,
    });
    expect(isGentlyInactive(activity, now)).toBe(true);
  });

  it("respects long gentleIntervalDays (30 days)", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-01-20T12:00:00Z", // 22 days ago
      gentleIntervalDays: 30,
    });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("returns false when touched exactly at the threshold boundary", () => {
    // 7 days ago exactly — not > threshold, so recently active
    const activity = makeActivity({
      lastTouchedAt: "2026-02-04T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(false);
  });

  it("returns true when touched just past the threshold", () => {
    const activity = makeActivity({
      lastTouchedAt: "2026-02-04T11:59:59Z", // 7 days + 1 second ago
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(activity, now)).toBe(true);
  });
});

// ─── categorizeActiveActivities ───────────────────

describe("categorizeActiveActivities", () => {
  const now = new Date("2026-02-11T12:00:00Z");

  it("returns empty arrays for empty input", () => {
    const result = categorizeActiveActivities([], now);
    expect(result.recentlyActive).toEqual([]);
    expect(result.gentlyInactive).toEqual([]);
  });

  it("separates recently active from gently inactive", () => {
    const recent = makeActivity({
      id: "recent",
      lastTouchedAt: "2026-02-10T12:00:00Z",
      gentleIntervalDays: 7,
    });
    const inactive = makeActivity({
      id: "inactive",
      lastTouchedAt: "2026-02-01T12:00:00Z",
      gentleIntervalDays: 7,
    });
    // No interval set → "No nudges" → never quiet
    const neverTouched = makeActivity({
      id: "never",
      lastTouchedAt: undefined,
    });

    const result = categorizeActiveActivities(
      [recent, inactive, neverTouched],
      now
    );

    expect(result.recentlyActive.map((a) => a.id)).toEqual([
      "recent",
      "never",
    ]);
    expect(result.gentlyInactive.map((a) => a.id)).toEqual(["inactive"]);
  });

  it("treats activities with no interval as never quiet", () => {
    const old = makeActivity({
      id: "old-no-interval",
      lastTouchedAt: "2025-01-01T00:00:00Z",
      // gentleIntervalDays: undefined → No nudges
    });

    const result = categorizeActiveActivities([old], now);

    expect(result.recentlyActive.map((a) => a.id)).toEqual([
      "old-no-interval",
    ]);
    expect(result.gentlyInactive).toEqual([]);
  });
});
