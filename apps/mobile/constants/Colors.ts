/**
 * Color tokens for the TLDR app.
 *
 * Includes:
 *   - Core palette: text, surface, accent, semantic colors
 *   - Life area palette: 8 muted accent colors for activity grouping
 *     Each color has an `accent` (badges, borders, headers) and
 *     a `tint` (subtle card backgrounds, section highlights).
 *     Colors are warm and muted — "watercolor, not neon."
 *
 * Usage:
 *   import { Colors, LifeAreaColors } from '@/constants';
 */

const tintColorLight = "#2563eb"; // blue-600
const tintColorDark = "#93c5fd"; // blue-300

/**
 * Core color palette (light and dark themes).
 * Dark theme tokens exist for future use; light is the active theme.
 */
const Colors = {
  light: {
    text: "#111827", // gray-900
    textSecondary: "#6b7280", // gray-500
    textMuted: "#9ca3af", // gray-400
    background: "#f8f8f6", // warm gray-50
    surface: "#ffffff",
    surfaceRaised: "#f3f4f6", // gray-100 — elevated surfaces, collapsed sections
    tint: tintColorLight,
    tabIconDefault: "#9ca3af",
    tabIconSelected: tintColorLight,
    border: "#e5e7eb", // gray-200
    borderLight: "#f0f0ee", // very subtle separator
    success: "#059669", // emerald-600
    warning: "#d97706", // amber-600
    danger: "#dc2626", // red-600
  },
  dark: {
    text: "#f9fafb", // gray-50
    textSecondary: "#9ca3af", // gray-400
    textMuted: "#6b7280", // gray-500
    background: "#111827", // gray-900
    surface: "#1f2937", // gray-800
    surfaceRaised: "#374151", // gray-700
    tint: tintColorDark,
    tabIconDefault: "#6b7280",
    tabIconSelected: tintColorDark,
    border: "#374151", // gray-700
    borderLight: "#1f2937", // gray-800
    success: "#34d399", // emerald-400
    warning: "#fbbf24", // amber-400
    danger: "#f87171", // red-400
  },
} as const;

/**
 * Life area color palette — 8 harmonious muted accents.
 *
 * Each color provides:
 *   `accent`  — medium tone for badges, headers, borders (accessible with white text)
 *   `tint`    — very light wash for card backgrounds, section highlights
 *
 * Colors chosen for warmth and harmony. Think watercolor, not neon.
 * Accent colors maintain ≥3:1 contrast ratio with white for large text / decorative use.
 */
export const LifeAreaColors = [
  { name: "sage", accent: "#5B7B6A", tint: "#EDF3EF" }, // green — nature, health
  { name: "rose", accent: "#B5727E", tint: "#F5EDEF" }, // pink — relationships, self-care
  { name: "ocean", accent: "#5B7FA0", tint: "#EDF1F5" }, // blue — learning, depth
  { name: "amber", accent: "#B08850", tint: "#F5F0E8" }, // golden — creativity, warmth
  { name: "lavender", accent: "#8B7BB5", tint: "#F0EDF5" }, // purple — spirituality, reflection
  { name: "terra", accent: "#B06A4F", tint: "#F5EDEA" }, // earth — physical, grounded
  { name: "teal", accent: "#4F8A87", tint: "#EDF3F2" }, // teal — growth, balance
  { name: "plum", accent: "#9B6B8A", tint: "#F3EDF0" }, // mauve — arts, expression
] as const;

/** Type for a single life area color entry */
export type LifeAreaColor = (typeof LifeAreaColors)[number];

/** Number of available life area colors */
export const LIFE_AREA_COLOR_COUNT = LifeAreaColors.length;

export default Colors;
