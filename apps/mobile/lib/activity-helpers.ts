/**
 * Pure helper functions for activity categorization.
 * No UI or side effects — used by hooks and components.
 */

import type { Activity } from "@tldr/domain";

/** Default gentle interval if not set on the activity (days). */
const DEFAULT_GENTLE_INTERVAL_DAYS = 7;

export interface CategorizedActivities {
  recentlyActive: Activity[];
  gentlyInactive: Activity[];
}

/**
 * Categorize active activities into "recently active" and "gently inactive."
 *
 * An activity is "gently inactive" if it hasn't been touched within its
 * gentle interval (or the default of 7 days). Otherwise it's "recently active."
 *
 * Activities without a `lastTouchedAt` are treated as gently inactive.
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
 */
export function isGentlyInactive(
  activity: Activity,
  now: Date = new Date()
): boolean {
  if (!activity.lastTouchedAt) {
    return true;
  }

  const intervalDays =
    activity.gentleIntervalDays ?? DEFAULT_GENTLE_INTERVAL_DAYS;
  const lastTouched = new Date(activity.lastTouchedAt);
  const thresholdMs = intervalDays * 24 * 60 * 60 * 1000;

  return now.getTime() - lastTouched.getTime() > thresholdMs;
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
  const diffMs = now.getTime() - last.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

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
