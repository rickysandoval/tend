/**
 * Life area weight computation for the "Where you've been lately" visualization.
 *
 * Weights are based only on touchpoints: each touchpoint in the window contributes
 * with inverse-decay (more recent = higher contribution). Groups with no touchpoints
 * in the window get weight 0.
 */

import type { LifeAreaGroup } from "./life-areas";
import { LifeAreaColors, type LifeAreaColor } from "@/constants/Colors";

/** Number of days of touchpoints used to compute life-area weight. */
export const TOUCHPOINT_WEIGHT_WINDOW_DAYS = 14;

export interface LifeAreaWeight {
  id: string | null;
  name: string;
  color: LifeAreaColor;
  weight: number;
  /** Number of touchpoints in the window that contributed to this area's weight (for debugging). */
  touchpointCount: number;
}

/** Minimal touchpoint shape for weight computation (activityId + timestamp). */
export interface TouchpointForWeight {
  activityId: string;
  timestamp: string;
}

/**
 * Days since a given ISO date string (e.g. lastTouchedAt) from "now".
 * Uses UTC date comparison; fractional days are floored.
 */
export function daysSince(dateIso: string, now: Date = new Date()): number {
  const then = new Date(dateIso);
  const ms = now.getTime() - then.getTime();
  return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
}

/**
 * Compute a single touchpoint's contribution using inverse decay: 1 / (1 + days ago).
 */
function touchpointContribution(timestampIso: string, now: Date): number {
  const days = daysSince(timestampIso, now);
  return 1 / (1 + days);
}

/**
 * Compute weight from a list of touchpoint timestamps in the last `windowDays`.
 * Each touchpoint contributes 1 / (1 + days_ago). Returns 0 when there are no touchpoints in the window.
 */
export function weightFromTouchpointTimestamps(
  timestamps: string[],
  options: {
    now?: Date;
    windowDays?: number;
  } = {}
): number {
  const now = options.now ?? new Date();
  const windowDays = options.windowDays ?? TOUCHPOINT_WEIGHT_WINDOW_DAYS;
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - windowDays);
  const cutoffIso = cutoff.toISOString();

  let sum = 0;
  for (const ts of timestamps) {
    if (ts < cutoffIso) continue;
    sum += touchpointContribution(ts, now);
  }
  return sum;
}

/**
 * Convert life area groups to per-area weights for visualization.
 * Requires touchpoints; weights are derived from touchpoints in the last two weeks
 * with inverse-decay. Groups with no touchpoints in the window get weight 0.
 *
 * Order of output matches input (groups already sorted by life-areas).
 */
export function lifeAreaGroupsToWeights(
  groups: LifeAreaGroup[],
  options: {
    touchpoints: TouchpointForWeight[];
    now?: Date;
    windowDays?: number;
  }
): LifeAreaWeight[] {
  const { touchpoints, now = new Date(), windowDays = TOUCHPOINT_WEIGHT_WINDOW_DAYS } = options;

  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - windowDays);
  const cutoffIso = cutoff.toISOString();

  return groups.map((g) => {
    const activityIds = new Set(g.activities.map((a) => a.id));
    const timestamps = touchpoints
      .filter((tp) => activityIds.has(tp.activityId))
      .map((tp) => tp.timestamp);
    const weight = weightFromTouchpointTimestamps(timestamps, { now, windowDays });
    const touchpointCount = timestamps.filter((ts) => ts >= cutoffIso).length;
    return {
      id: g.id,
      name: g.name,
      color: g.color,
      weight,
      touchpointCount,
    };
  });
}

/** Minimal activity shape for activity-level weight computation. */
export interface ActivityForWeight {
  id: string;
  name: string;
}

/**
 * Convert activities to per-activity weights for visualization (e.g. bubbles by activity in a life area).
 * Same inverse-decay logic as life areas; assigns a color per activity by index for differentiation.
 */
export function activitiesToWeights(
  activities: ActivityForWeight[],
  options: {
    touchpoints: TouchpointForWeight[];
    now?: Date;
    windowDays?: number;
  }
): Array<{ id: string; name: string; color: LifeAreaColor; weight: number; touchpointCount: number }> {
  const { touchpoints, now = new Date(), windowDays = TOUCHPOINT_WEIGHT_WINDOW_DAYS } = options;
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - windowDays);
  const cutoffIso = cutoff.toISOString();

  return activities.map((activity, index) => {
    const timestamps = touchpoints
      .filter((tp) => tp.activityId === activity.id)
      .map((tp) => tp.timestamp);
    const weight = weightFromTouchpointTimestamps(timestamps, { now, windowDays });
    const touchpointCount = timestamps.filter((ts) => ts >= cutoffIso).length;
    const color = LifeAreaColors[index % LifeAreaColors.length];
    return {
      id: activity.id,
      name: activity.name,
      color,
      weight,
      touchpointCount,
    };
  });
}
