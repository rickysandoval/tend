/**
 * Color utilities for life area settings: hex/HSL conversion and contrast.
 *
 * Used for: hex input ↔ picker sync, relative luminance for "too light" warning.
 */

/** Parse #RGB or #RRGGBB to r,g,b in 0-255. Returns null if invalid. */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace(/^#/, "").trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  return null;
}

/** r,g,b in 0-255 to #RRGGBB. */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** RGB 0-255 -> HSL H 0-360, S and L 0-1. */
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      default: h = ((rn - gn) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s, l };
}

/** HSL to RGB 0-255. */
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360 / 360;
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hueToChannel(p, q, hue + 1 / 3);
    g = hueToChannel(p, q, hue);
    b = hueToChannel(p, q, hue - 1 / 3);
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

function hueToChannel(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

/** Hex to HSL. Returns null if hex invalid. */
export function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return rgbToHsl(rgb.r, rgb.g, rgb.b);
}

/** HSL to #RRGGBB. */
export function hslToHex(h: number, s: number, l: number): string {
  const rgb = hslToRgb(h, s, l);
  return rgbToHex(rgb.r, rgb.g, rgb.b);
}

/**
 * Relative luminance (0–1) of a color on a white-like background.
 * WCAG: contrast ratio = (L1 + 0.05) / (L2 + 0.05). We use L2 = 1 (white).
 * If luminance > ~0.7 the color is "light" and may be hard to read on white.
 */
export function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const [rs, gs, bs] = [rgb.r, rgb.g, rgb.b].map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/** Threshold from phase notes: relative luminance > 0.7 = "may be hard to read on light backgrounds". */
export const CONTRAST_WARNING_LUMINANCE_THRESHOLD = 0.7;

/** Returns true if the color (hex) is too light for readable contrast on white. */
export function isTooLightForContrast(hex: string): boolean {
  const L = relativeLuminance(hex);
  return L != null && L > CONTRAST_WARNING_LUMINANCE_THRESHOLD;
}

/** Check if a string is valid #RGB or #RRGGBB. */
export function isValidHex(hex: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex.trim());
}

/**
 * Derive a light tint from a hex accent (for cards/headers).
 * Blends the color with white so the result is a very light wash, similar to palette tints.
 */
export function hexToTint(hex: string, whiteRatio = 0.92): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#f5f5f5";
  const t = Math.max(0, Math.min(1, whiteRatio));
  const r = Math.round(rgb.r * (1 - t) + 255 * t);
  const g = Math.round(rgb.g * (1 - t) + 255 * t);
  const b = Math.round(rgb.b * (1 - t) + 255 * t);
  return rgbToHex(r, g, b);
}

/** Normalize hex to #RRGGBB (expand #RGB if needed). */
export function normalizeHex(hex: string): string {
  const s = hex.replace(/^#/, "").trim();
  if (s.length === 3) {
    return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`;
  }
  return s.length === 6 ? `#${s}` : hex;
}
