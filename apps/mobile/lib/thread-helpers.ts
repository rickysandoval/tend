/**
 * Pure helper functions for thread categorization.
 * No UI or side effects — used by hooks and components.
 */

import type { Thread } from "@/lib/api/types";

export interface CategorizedThreads {
  recentlyActive: Thread[];
  gentlyInactive: Thread[];
}

/**
 * Categorize active threads into "recently active" and "gently inactive."
 *
 * A thread is "gently inactive" if it hasn't been touched within its
 * gentle interval. Threads with no explicit interval ("No nudges")
 * are never considered gently inactive.
 *
 * Baseline date: `(lastTouchedAt ?? createdAt)`.
 */
export function categorizeActiveThreads(
  threads: Thread[],
  now: Date = new Date()
): CategorizedThreads {
  const recentlyActive: Thread[] = [];
  const gentlyInactive: Thread[] = [];

  for (const thread of threads) {
    if (isGentlyInactive(thread, now)) {
      gentlyInactive.push(thread);
    } else {
      recentlyActive.push(thread);
    }
  }

  return { recentlyActive, gentlyInactive };
}

/**
 * Check if a thread is "gently inactive" — hasn't been touched
 * within its gentle interval.
 *
 * Rules:
 *   - `gentleIntervalDays` null/undefined  → "No nudges" → never quiet
 *   - Otherwise compare `(lastTouchedAt ?? createdAt)` against the interval
 */
export function isGentlyInactive(
  thread: Thread,
  now: Date = new Date(),
  overrideLastTouchedAt?: string | undefined
): boolean {
  // "No nudges" — user opted out of quiet reminders
  const intervalDays = thread.gentleIntervalDays;
  if (intervalDays == null) {
    return false;
  }

  // Use override (e.g. effective last touched after reset date), then lastTouchedAt, then createdAt
  const lastTouched = overrideLastTouchedAt !== undefined ? overrideLastTouchedAt : thread.lastTouchedAt;
  const baseline = lastTouched ?? thread.createdAt;
  const baselineDate = new Date(baseline);
  const thresholdMs = intervalDays * 24 * 60 * 60 * 1000;

  return now.getTime() - baselineDate.getTime() > thresholdMs;
}

/**
 * Return the effective last-touched timestamp, applying a reset date floor.
 * If lastTouchedAt predates the reset date (or is absent), returns undefined —
 * the thread is treated as never touched in the current baseline.
 */
export function effectiveLastTouched(
  lastTouchedAt: string | undefined,
  resetDate: string | null | undefined
): string | undefined {
  if (!lastTouchedAt) return undefined;
  if (!resetDate) return lastTouchedAt;
  return lastTouchedAt >= resetDate ? lastTouchedAt : undefined;
}

/**
 * Number of calendar days between two dates (midnight-to-midnight).
 * Used so "yesterday" / "2 days ago" match user expectation, not raw 24h periods.
 */
export function getCalendarDaysAgo(date: Date, now: Date = new Date()): number {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round(
    (todayStart.getTime() - dateStart.getTime()) / (24 * 60 * 60 * 1000)
  );
}

/**
 * Format a relative time description for when a thread was last touched.
 * Returns a calm, non-punitive description.
 */
export function formatLastTouched(
  lastTouchedAt: string | undefined
): string {
  if (!lastTouchedAt) {
    return "No touchpoints yet";
  }

  const now = new Date();
  const last = new Date(lastTouchedAt);
  const diffDays = getCalendarDaysAgo(last, now);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  const months = Math.floor(diffDays / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

/**
 * Human-readable label for nudge/reminder interval (gentle interval).
 * Matches the labels used in Edit Thread / reminder settings.
 */
export function formatGentleIntervalLabel(days: number | undefined): string {
  if (days === undefined || days === null) return "No nudges";
  if (days <= 3) return "Every few days";
  if (days <= 7) return "Weekly";
  if (days <= 14) return "Twice a month";
  return "Monthly";
}
