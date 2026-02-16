import { describe, expect, it } from "vitest";
import { packCircles } from "./circle-packing";

function distance(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

describe("packCircles", () => {
  it("returns empty array for empty input", () => {
    expect(packCircles([])).toEqual([]);
  });

  it("places single circle at origin", () => {
    const result = packCircles([10]);
    expect(result).toHaveLength(1);
    expect(result[0].x).toBe(0);
    expect(result[0].y).toBe(0);
    expect(result[0].r).toBeGreaterThan(0);
  });

  it("places two circles tangent (no overlap)", () => {
    const result = packCircles([10, 5], { maxRadius: 100 });
    expect(result).toHaveLength(2);
    const d = distance(result[0].x, result[0].y, result[1].x, result[1].y);
    expect(d).toBeGreaterThanOrEqual(result[0].r + result[1].r - 0.01);
  });

  it("output has no overlapping circles", () => {
    const radii = [20, 15, 10, 8, 5];
    const result = packCircles(radii, { maxRadius: 50 });
    expect(result).toHaveLength(radii.length);
    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const d = distance(
          result[i].x,
          result[i].y,
          result[j].x,
          result[j].y
        );
        expect(d).toBeGreaterThanOrEqual(result[i].r + result[j].r - 0.01);
      }
    }
  });

  it("output is bounded within maxRadius", () => {
    const radii = [15, 12, 10, 8];
    const maxRadius = 1;
    const result = packCircles(radii, { maxRadius });
    for (const c of result) {
      const distFromOrigin = Math.hypot(c.x, c.y);
      expect(distFromOrigin + c.r).toBeLessThanOrEqual(maxRadius + 0.01);
    }
  });

  it("centroid of circle centers is at origin", () => {
    const radii = [20, 15, 10, 8, 5];
    const result = packCircles(radii, { maxRadius: 50 });
    const cx = result.reduce((s, c) => s + c.x, 0) / result.length;
    const cy = result.reduce((s, c) => s + c.y, 0) / result.length;
    expect(Math.abs(cx)).toBeLessThan(0.01);
    expect(Math.abs(cy)).toBeLessThan(0.01);
  });

  it("respects padding option", () => {
    const radii = [10, 10];
    const noPad = packCircles(radii, { maxRadius: 100, padding: 0 });
    const withPad = packCircles(radii, { maxRadius: 100, padding: 5 });
    const dNo = distance(noPad[0].x, noPad[0].y, noPad[1].x, noPad[1].y);
    const dWith = distance(withPad[0].x, withPad[0].y, withPad[1].x, withPad[1].y);
    expect(dWith).toBeGreaterThanOrEqual(dNo);
  });

  it("preserves input order of radii in output", () => {
    const radii = [1, 100, 10];
    const result = packCircles(radii);
    expect(result[0].r).toBeLessThan(result[1].r);
    expect(result[1].r).toBeGreaterThan(result[2].r);
    expect(result.map((c) => c.r).sort((a, b) => b - a)).toEqual([
      result[1].r,
      result[2].r,
      result[0].r,
    ]);
  });
});
