/**
 * Build visualization items (positions + radii) from weights and tuning params.
 * Single place for the weight -> radius -> pack formula used by overview and life-area detail.
 */

import { packCircles } from "./circle-packing";
import type { LifeAreaWeight } from "./weight-from-life-areas";
import type { ResolvedLifeAreaColor } from "./life-areas";

export interface VizParams {
  minR: number;
  maxR: number;
  minREmpty: number;
  referenceWeightMax: number;
  padding: number;
  repulsionIterations: number;
  maxRadiusMultiplier: number;
  overlapFactor: number;
}

export const DEFAULT_VIZ_PARAMS: VizParams = {
  minR: 0.15,
  maxR: 0.65,
  minREmpty: 0.11,
  referenceWeightMax: 1,
  padding: 0.01,
  repulsionIterations: 12,
  maxRadiusMultiplier: 1.5,
  overlapFactor: 0.99,
};

export interface VizItem {
  id: string | null;
  name: string;
  color: ResolvedLifeAreaColor;
  x: number;
  y: number;
  r: number;
  empty?: boolean;
}

/**
 * Convert weights to circle positions and radii for the life area visualization.
 * Uses sqrt(weight) scaling and optional weight scale so low-presence sets don't look oversized.
 */
export function weightsToVizItems(
  weights: LifeAreaWeight[],
  params: VizParams = DEFAULT_VIZ_PARAMS
): VizItem[] {
  if (weights.length === 0) return [];

  const {
    minR,
    maxR,
    minREmpty,
    referenceWeightMax,
    padding,
    repulsionIterations,
    maxRadiusMultiplier,
    overlapFactor,
  } = params;

  const maxWeightInSet = Math.max(0, ...weights.map((w) => w.weight));
  const weightScale =
    maxWeightInSet <= 0
      ? 1
      : Math.min(
          1,
          Math.sqrt(maxWeightInSet) / Math.sqrt(referenceWeightMax)
        );

  const radii = weights.map((w) => {
    if (w.weight === 0) return minREmpty;
    const s = Math.sqrt(w.weight);
    const t = Math.min(1, s / Math.sqrt(referenceWeightMax));
    return (minR + t * (maxR - minR)) * weightScale;
  });

  const packed = packCircles(radii, {
    maxRadius: maxRadiusMultiplier * weightScale,
    padding,
    repulsionIterations,
  });

  return weights.map((w, i) => ({
    id: w.id,
    name: w.name,
    color: w.color,
    x: packed[i].x,
    y: packed[i].y,
    r: packed[i].r * overlapFactor,
    empty: w.weight === 0,
  }));
}
