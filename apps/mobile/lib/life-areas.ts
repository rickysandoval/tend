/**
 * Life area logic — pure functions for color mapping and activity grouping.
 *
 * Life areas are derived from the existing `category` field on activities.
 * No backend changes — purely client-side derivation.
 *
 * Color mapping is deterministic: the same life area name always maps to
 * the same color across sessions (hash-based).
 */

import type { Activity } from "@tldr/domain";
import { LifeAreaColors, type LifeAreaColor } from "@/constants/Colors";

// ─── Types ──────────────────────────────────────────────

/** A life area with its activities and metadata. */
export interface LifeArea {
  /** The life area name (category string, or "Other" for uncategorized) */
  name: string;
  /** Assigned palette color */
  color: LifeAreaColor;
  /** Activities in this area */
  activities: Activity[];
  /** Number of activities */
  activityCount: number;
  /** Most recent touch across all activities in this area */
  lastTouchedAt: string | undefined;
  /** Whether this is the "Other" (uncategorized) group */
  isUncategorized: boolean;
}

/** The label used for activities without a category. */
export const UNCATEGORIZED_AREA_NAME = "Other";

// ─── Color Mapping ──────────────────────────────────────

/**
 * Simple deterministic string hash (djb2 variant).
 * Produces a consistent non-negative integer for any string.
 */
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return hash >>> 0; // ensure non-negative
}

/**
 * Map a life area name to a palette color.
 * Deterministic — the same name always returns the same color.
 *
 * @param areaName - The life area name (category string)
 * @returns The assigned LifeAreaColor from the palette
 */
export function getLifeAreaColor(areaName: string): LifeAreaColor {
  const index = hashString(areaName.toLowerCase().trim()) % LifeAreaColors.length;
  return LifeAreaColors[index];
}

// ─── Grouping ───────────────────────────────────────────

/**
 * Group activities by their category (life area).
 *
 * Activities without a category are grouped under "Other".
 * Each group includes metadata: color, activity count, last touched.
 * Groups are sorted: alphabetical by name, "Other" always last.
 *
 * @param activities - Array of activities to group
 * @returns Array of LifeArea objects, sorted alphabetically with "Other" last
 */
export function groupActivitiesByLifeArea(activities: Activity[]): LifeArea[] {
  const areaMap = new Map<string, Activity[]>();

  for (const activity of activities) {
    const areaName = activity.category?.trim() || UNCATEGORIZED_AREA_NAME;
    const existing = areaMap.get(areaName);
    if (existing) {
      existing.push(activity);
    } else {
      areaMap.set(areaName, [activity]);
    }
  }

  const areas: LifeArea[] = [];

  for (const [name, areaActivities] of areaMap) {
    const isUncategorized = name === UNCATEGORIZED_AREA_NAME;
    const color = isUncategorized
      ? LifeAreaColors[0] // "Other" gets a stable default color
      : getLifeAreaColor(name);

    // Find the most recent touch across all activities in this area
    const lastTouchedAt = getMostRecentTouch(areaActivities);

    areas.push({
      name,
      color,
      activities: areaActivities,
      activityCount: areaActivities.length,
      lastTouchedAt,
      isUncategorized,
    });
  }

  // Sort: alphabetical, "Other" last
  areas.sort((a, b) => {
    if (a.isUncategorized) return 1;
    if (b.isUncategorized) return -1;
    return a.name.localeCompare(b.name);
  });

  return areas;
}

/**
 * Get the most recent `lastTouchedAt` from a set of activities.
 * Returns undefined if none have been touched.
 */
function getMostRecentTouch(activities: Activity[]): string | undefined {
  let latest: string | undefined;
  for (const a of activities) {
    if (!a.lastTouchedAt) continue;
    if (!latest || a.lastTouchedAt > latest) {
      latest = a.lastTouchedAt;
    }
  }
  return latest;
}

/**
 * Get unique life area names from a list of activities.
 * Useful for the create flow's area picker.
 *
 * @param activities - Array of activities
 * @returns Array of unique, non-empty category strings (no "Other")
 */
export function getUniqueLifeAreas(activities: Activity[]): string[] {
  const seen = new Set<string>();
  for (const a of activities) {
    if (a.category?.trim()) {
      seen.add(a.category.trim());
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}
