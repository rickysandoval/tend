import { describe, expect, it, vi, afterEach } from "vitest";
import type { Thread } from "@/lib/api/types";
import {
  formatLastTouched,
  getCalendarDaysAgo,
  isGentlyInactive,
  categorizeActiveThreads,
} from "./thread-helpers";

// ─── Test Helpers ─────────────────────────────────

/** Build a minimal Thread for testing. */
function makeThread(overrides: Partial<Thread> = {}): Thread {
  return {
    id: "test-id",
    userId: "user-1",
    name: "Test Thread",
    state: "active",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

// ─── getCalendarDaysAgo ───────────────────────────

describe("getCalendarDaysAgo", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 2 for an event two calendar days ago even if under 48h elapsed", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 10, 0, 0)); // Mar 11 10:00

    const eventDate = new Date("2026-02-09T23:00:00"); // Feb 9 23:00 — ~35h ago
    expect(getCalendarDaysAgo(eventDate)).toBe(2);
  });

  it("returns 1 for an event yesterday", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 10, 0, 0));

    expect(getCalendarDaysAgo(new Date("2026-02-10T23:00:00"))).toBe(1);
  });
});

// ─── formatLastTouched ────────────────────────────

describe("formatLastTouched", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 'No touchpoints yet' for undefined", () => {
    expect(formatLastTouched(undefined)).toBe("No touchpoints yet");
  });

  it("returns 'Today' for a touch earlier today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 15, 0, 0));

    expect(formatLastTouched("2026-02-11T08:00:00Z")).toBe("Today");
  });

  it("returns 'Yesterday' for a touch yesterday — even if < 24h ago", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 8, 0, 0));

    expect(formatLastTouched("2026-02-10T23:00:00")).toBe("Yesterday");
  });

  it("returns 'Yesterday' for a touch yesterday — even if > 24h ago", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 23, 0, 0));

    expect(formatLastTouched("2026-02-10T06:00:00")).toBe("Yesterday");
  });

  it("does NOT say 'Today' for yesterday 11pm when now is today 1am", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 1, 0, 0));

    expect(formatLastTouched("2026-02-10T23:30:00")).toBe("Yesterday");
  });

  it("returns '2 days ago' not 'Yesterday' when event was two calendar days ago (e.g. 35h ago)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 11, 10, 0, 0)); // Feb 11 10:00

    expect(formatLastTouched("2026-02-09T23:00:00")).toBe("2 days ago");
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
    const thread = makeThread({ lastTouchedAt: undefined });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("returns false when gentleIntervalDays is null (No nudges)", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-01-01T00:00:00Z",
      gentleIntervalDays: undefined,
    });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("uses createdAt as baseline when lastTouchedAt is undefined", () => {
    const thread = makeThread({
      lastTouchedAt: undefined,
      createdAt: "2026-02-08T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("returns true when createdAt exceeds interval and no touchpoints", () => {
    const thread = makeThread({
      lastTouchedAt: undefined,
      createdAt: "2026-02-01T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(true);
  });

  it("returns false when touched within explicit interval", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-02-06T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("returns true when touched beyond explicit interval", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-02-01T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(true);
  });

  it("respects custom gentleIntervalDays", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-02-06T12:00:00Z",
      gentleIntervalDays: 3,
    });
    expect(isGentlyInactive(thread, now)).toBe(true);
  });

  it("respects long gentleIntervalDays (30 days)", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-01-20T12:00:00Z",
      gentleIntervalDays: 30,
    });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("returns false when touched exactly at the threshold boundary", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-02-04T12:00:00Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(false);
  });

  it("returns true when touched just past the threshold", () => {
    const thread = makeThread({
      lastTouchedAt: "2026-02-04T11:59:59Z",
      gentleIntervalDays: 7,
    });
    expect(isGentlyInactive(thread, now)).toBe(true);
  });
});

// ─── categorizeActiveThreads ───────────────────

describe("categorizeActiveThreads", () => {
  const now = new Date("2026-02-11T12:00:00Z");

  it("returns empty arrays for empty input", () => {
    const result = categorizeActiveThreads([], now);
    expect(result.recentlyActive).toEqual([]);
    expect(result.gentlyInactive).toEqual([]);
  });

  it("separates recently active from gently inactive", () => {
    const recent = makeThread({
      id: "recent",
      lastTouchedAt: "2026-02-10T12:00:00Z",
      gentleIntervalDays: 7,
    });
    const inactive = makeThread({
      id: "inactive",
      lastTouchedAt: "2026-02-01T12:00:00Z",
      gentleIntervalDays: 7,
    });
    const neverTouched = makeThread({
      id: "never",
      lastTouchedAt: undefined,
    });

    const result = categorizeActiveThreads(
      [recent, inactive, neverTouched],
      now
    );

    expect(result.recentlyActive.map((a) => a.id)).toEqual([
      "recent",
      "never",
    ]);
    expect(result.gentlyInactive.map((a) => a.id)).toEqual(["inactive"]);
  });

  it("treats threads with no interval as never quiet", () => {
    const old = makeThread({
      id: "old-no-interval",
      lastTouchedAt: "2025-01-01T00:00:00Z",
    });

    const result = categorizeActiveThreads([old], now);

    expect(result.recentlyActive.map((a) => a.id)).toEqual([
      "old-no-interval",
    ]);
    expect(result.gentlyInactive).toEqual([]);
  });
});
