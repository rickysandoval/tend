/**
 * Pure helper functions for activity categorization.
 * No UI or side effects — used by hooks and components.
 */

import type { Activity } from "@tldr/domain";

export interface CategorizedActivities {
  recentlyActive: Activity[];
  gentlyInactive: Activity[];
}

/**
 * Categorize active activities into "recently active" and "gently inactive."
 *
 * An activity is "gently inactive" if it hasn't been touched within its
 * gentle interval. Activities with no explicit interval ("No nudges")
 * are never considered gently inactive.
 *
 * Baseline date: `(lastTouchedAt ?? createdAt)`.
 */
export function categorizeActiveActivities(
  activities: Activity[],
  now: Date = new Date()
): CategorizedActivities {
  const recentlyActive: Activity[] = [];
  const gentlyInactive: Activity[] = [];

  for (const activity of activities) {
    if (isGentlyInactive(activity, now)) {
      gentlyInactive.push(activity);
    } else {
      recentlyActive.push(activity);
    }
  }

  return { recentlyActive, gentlyInactive };
}

/**
 * Check if an activity is "gently inactive" — hasn't been touched
 * within its gentle interval.
 *
 * Rules:
 *   - `gentleIntervalDays` null/undefined  → "No nudges" → never quiet
 *   - Otherwise compare `(lastTouchedAt ?? createdAt)` against the interval
 */
export function isGentlyInactive(
  activity: Activity,
  now: Date = new Date()
): boolean {
  // "No nudges" — user opted out of quiet reminders
  const intervalDays = activity.gentleIntervalDays;
  if (intervalDays == null) {
    return false;
  }

  // Use lastTouchedAt if available, otherwise fall back to createdAt
  const baseline = activity.lastTouchedAt ?? activity.createdAt;
  const baselineDate = new Date(baseline);
  const thresholdMs = intervalDays * 24 * 60 * 60 * 1000;

  return now.getTime() - baselineDate.getTime() > thresholdMs;
}

/**
 * Format a relative time description for when an activity was last touched.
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

  // Compare by calendar date, not elapsed milliseconds.
  // This avoids "11pm yesterday" showing as "Today" because it's < 24h ago.
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastDateStart = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  const diffDays = Math.round(
    (todayStart.getTime() - lastDateStart.getTime()) / (24 * 60 * 60 * 1000)
  );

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
 * Matches the labels used in Edit Activity / reminder settings.
 */
export function formatGentleIntervalLabel(days: number | undefined): string {
  if (days === undefined || days === null) return "No nudges";
  if (days <= 3) return "Every few days";
  if (days <= 7) return "Weekly";
  if (days <= 14) return "Twice a month";
  return "Monthly";
}
