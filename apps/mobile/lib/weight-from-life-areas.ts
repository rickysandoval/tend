/**
 * Life area weight computation for the "Where you've been lately" visualization.
 *
 * Converts LifeAreaGroup[] (from useActiveActivitiesByLifeArea) into per-area
 * weights that are monotonic in recency: more recent activity → larger weight.
 * Quiet or never-touched areas receive a minimum weight so they still get a
 * small visible circle (no "zero" punishment).
 */

import type { LifeAreaGroup } from "./life-areas";
import type { LifeAreaColor } from "@/constants/Colors";

/** Minimum weight so quiet/never-touched areas still get a small radius. */
export const MIN_WEIGHT = 0.25;

/** Weight formula: recency-only (linear decay over ~8 days). */
export const FORMULA_RECENCY = "recency" as const;
/** Weight formula: inverse decay (1 / (1 + days)). */
export const FORMULA_INVERSE_DECAY = "inverse-decay" as const;

export type WeightFormula = typeof FORMULA_RECENCY | typeof FORMULA_INVERSE_DECAY;

export interface LifeAreaWeight {
  id: string | null;
  name: string;
  color: LifeAreaColor;
  weight: number;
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
 * Compute weight from days since last touch.
 * - recency: max(MIN_WEIGHT, 8 - days) — touched today ≈ 8, a week ago ≈ 1, older/never → MIN_WEIGHT.
 * - inverse-decay: max(MIN_WEIGHT, 1 / (1 + days)) — touched today = 1, decays smoothly.
 * When lastTouchedAt is undefined (never touched), weight = MIN_WEIGHT.
 */
export function weightFromDaysSinceTouch(
  days: number | undefined,
  formula: WeightFormula,
  minWeight: number = MIN_WEIGHT
): number {
  if (days === undefined) return minWeight;
  if (formula === FORMULA_RECENCY) {
    const w = 8 - days;
    return w > 0 ? Math.max(minWeight, w) : minWeight;
  }
  // inverse-decay
  const w = 1 / (1 + days);
  return Math.max(minWeight, w);
}

/**
 * Convert life area groups to per-area weights for visualization.
 * Weights are deterministic and monotonic in "more recent → larger."
 * Order of output matches input (groups already sorted by life-areas).
 */
export function lifeAreaGroupsToWeights(
  groups: LifeAreaGroup[],
  options: {
    formula?: WeightFormula;
    minWeight?: number;
    now?: Date;
  } = {}
): LifeAreaWeight[] {
  const formula = options.formula ?? FORMULA_RECENCY;
  const minWeight = options.minWeight ?? MIN_WEIGHT;
  const now = options.now ?? new Date();

  return groups.map((g) => {
    const days =
      g.lastTouchedAt === undefined
        ? undefined
        : daysSince(g.lastTouchedAt, now);
    const weight = weightFromDaysSinceTouch(days, formula, minWeight);
    return {
      id: g.id,
      name: g.name,
      color: g.color,
      weight,
    };
  });
}
