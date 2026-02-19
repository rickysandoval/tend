/**
 * Life area logic — pure functions for color mapping and activity grouping.
 *
 * Life areas are now first-class backend entities. Grouping uses `activity.lifeAreaId`
 * and fetched `LifeArea` metadata (name, color). Falls back to hash-based colors
 * when a life area has no stored color.
 *
 * Color mapping is deterministic: the same life area name always maps to
 * the same color across sessions (hash-based fallback).
 *
 * Stored color may be a palette name or a hex string (#RRGGBB / #RGB). Custom hex
 * is resolved to { accent, tint } via hexToTint for display everywhere.
 */

import type { LifeArea } from "@tldr/domain";
import type { Activity } from "@/lib/api/types";
import { LifeAreaColors, type LifeAreaColor } from "@/constants/Colors";
import { isValidHex, normalizeHex, hexToTint } from "@/lib/color-utils";

// ─── Types ──────────────────────────────────────────────

/**
 * Resolved life area color: either a palette entry (with name) or a custom hex
 * (accent + derived tint). All consumers use only accent and tint for display.
 */
export type ResolvedLifeAreaColor = LifeAreaColor | { accent: string; tint: string };

/** A life area group with its activities and rendering metadata. */
export interface LifeAreaGroup {
  /** Life area backend ID (null for "Other" group) */
  id: string | null;
  /** The life area name (or "Other" for uncategorized) */
  name: string;
  /** Resolved color (palette or custom hex) for section headers, borders, badges */
  color: ResolvedLifeAreaColor;
  /** Activities in this area */
  activities: Activity[];
  /** Number of activities */
  activityCount: number;
  /** Most recent touch across all activities in this area */
  lastTouchedAt: string | undefined;
  /** Whether this is the "Other" (uncategorized) group */
  isUncategorized: boolean;
}

/** The label used for activities without a life area. */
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
 * Map a life area name to a palette color (hash-based fallback).
 * Deterministic — the same name always returns the same color.
 */
export function getLifeAreaColor(areaName: string): LifeAreaColor {
  const index = hashString(areaName.toLowerCase().trim()) % LifeAreaColors.length;
  return LifeAreaColors[index];
}

/**
 * Resolve color for a life area: stored color (palette name or hex) or hash fallback.
 * If stored color is hex (#RRGGBB or #RGB), returns { accent, tint } with derived tint.
 */
export function resolveLifeAreaColor(lifeArea?: LifeArea): ResolvedLifeAreaColor {
  if (lifeArea?.color) {
    const raw = lifeArea.color.trim();
    if (isValidHex(raw)) {
      const accent = normalizeHex(raw);
      return { accent, tint: hexToTint(accent) };
    }
    const stored = LifeAreaColors.find((c) => c.name === lifeArea.color);
    if (stored) return stored;
  }
  if (lifeArea?.name) {
    return getLifeAreaColor(lifeArea.name);
  }
  return LifeAreaColors[0]; // default fallback
}

// ─── Grouping ───────────────────────────────────────────

/**
 * Group activities by their lifeAreaId, using fetched LifeArea metadata.
 *
 * Activities without a lifeAreaId are grouped under "Other".
 * Each group includes metadata: color, activity count, last touched.
 * Groups are sorted: by sortOrder (if set), then alphabetical, "Other" always last.
 *
 * @param activities - Array of activities to group
 * @param lifeAreas - Array of LifeArea entities from backend
 * @returns Array of LifeAreaGroup objects, sorted with "Other" last
 */
export function groupActivitiesByLifeArea(
  activities: Activity[],
  lifeAreas: LifeArea[] = []
): LifeAreaGroup[] {
  // Build a lookup map: id → LifeArea
  const areaById = new Map<string, LifeArea>();
  for (const la of lifeAreas) {
    areaById.set(la.id, la);
  }

  // Group activities by lifeAreaId (null → "Other")
  const groupMap = new Map<string | null, Activity[]>();

  for (const activity of activities) {
    const key = activity.lifeAreaId ?? null;
    const existing = groupMap.get(key);
    if (existing) {
      existing.push(activity);
    } else {
      groupMap.set(key, [activity]);
    }
  }

  const groups: LifeAreaGroup[] = [];

  for (const [lifeAreaId, areaActivities] of groupMap) {
    const isUncategorized = lifeAreaId === null;
    const lifeArea = lifeAreaId ? areaById.get(lifeAreaId) : undefined;

    // Determine name and color
    const name = isUncategorized
      ? UNCATEGORIZED_AREA_NAME
      : lifeArea?.name ?? "Unknown";
    const color = isUncategorized
      ? LifeAreaColors[0]
      : resolveLifeAreaColor(lifeArea);

    const lastTouchedAt = getMostRecentTouch(areaActivities);

    groups.push({
      id: lifeAreaId,
      name,
      color,
      activities: areaActivities,
      activityCount: areaActivities.length,
      lastTouchedAt,
      isUncategorized,
    });
  }

  // Include life areas that have no activities so they still appear on overview/all-threads
  for (const lifeArea of lifeAreas) {
    if (groupMap.has(lifeArea.id)) continue;
    groups.push({
      id: lifeArea.id,
      name: lifeArea.name,
      color: resolveLifeAreaColor(lifeArea),
      activities: [],
      activityCount: 0,
      lastTouchedAt: undefined,
      isUncategorized: false,
    });
  }

  // Sort: by sortOrder (if life area has it), then alphabetical, "Other" last
  groups.sort((a, b) => {
    if (a.isUncategorized) return 1;
    if (b.isUncategorized) return -1;
    const aOrder = a.id ? areaById.get(a.id)?.sortOrder : undefined;
    const bOrder = b.id ? areaById.get(b.id)?.sortOrder : undefined;
    if (aOrder != null && bOrder != null) return aOrder - bOrder;
    if (aOrder != null) return -1;
    if (bOrder != null) return 1;
    return a.name.localeCompare(b.name);
  });

  return groups;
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
