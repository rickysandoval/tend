/**
 * Color tokens for the Tend app.
 *
 * Structure follows UI color palette best practices: primary (dominant canvas),
 * secondary (supporting), and accent (interactive) — the accent must contrast
 * with primary/secondary so actions stand out. See:
 * https://www.interaction-design.org/literature/article/ui-color-palette
 *
 * ─── PALETTE HIERARCHY ─────────────────────────────────────────────────────
 *
 * PRIMARY (60%) — dominant canvas, most of the UI
 *   background, surface, surfaceRaised, text, textSecondary, textMuted
 *
 * SECONDARY (30%) — supporting elements, structure
 *   border, borderLight
 *
 * ACCENT (10%) — interactive elements only; must contrast with primary
 *   tint — buttons, links, tab bar, FAB, selected chips, focus rings
 *
 * SEMANTIC — status and feedback (non-interactive badges, alerts)
 *   statusActive, success, warning, danger
 *
 * LIFE AREA COLORS — contextual only: section headers, activity card left border.
 *   Do NOT use for: timeline dots, status dots, chips, summaries.
 *
 * Usage:
 *   import { Colors, LifeAreaColors } from '@/constants';
 */

// Accent — interactive elements; must contrast with primary neutrals
const accentLight = "#4F46E5"; // indigo-600 — warmer than pure blue
const accentDark = "#818CF8"; // indigo-400 — for future dark mode

// Status badge colors — distinct hues for quick scanning
const statusActiveLight = "#4E7BA5";   // ocean blue — in progress
const statusActiveDark = "#7BA3C7";
const statusIdeaLight = "#B08248";     // amber — incubating
const statusIdeaDark = "#C9A060";
const statusCompletedLight = "#059669"; // emerald — done
const statusCompletedDark = "#34d399";
const statusArchivedLight = "#64748B";  // slate — put away
const statusArchivedDark = "#94a3b8";

/**
 * Core color palette (light and dark themes).
 * Dark theme tokens exist for future use; light is the active theme.
 */
const Colors = {
  light: {
    // Primary (dominant)
    text: "#111827", // gray-900
    textSecondary: "#6b7280", // gray-500
    textMuted: "#9ca3af", // gray-400
    background: "#f8f8f6", // warm gray-50
    surface: "#ffffff",
    surfaceRaised: "#f3f4f6", // gray-100 — elevated surfaces
    // Secondary (structure)
    border: "#e5e7eb", // gray-200
    borderLight: "#f0f0ee", // very subtle separator
    // Accent (interactive only)
    tint: accentLight,
    tabIconDefault: "#9ca3af",
    tabIconSelected: accentLight,
    // Semantic / status badges
    statusActive: statusActiveLight,
    statusIdea: statusIdeaLight,
    statusCompleted: statusCompletedLight,
    statusArchived: statusArchivedLight,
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
    border: "#374151", // gray-700
    borderLight: "#1f2937", // gray-800
    tint: accentDark,
    tabIconDefault: "#6b7280",
    tabIconSelected: accentDark,
    statusActive: statusActiveDark,
    statusIdea: statusIdeaDark,
    statusCompleted: statusCompletedDark,
    statusArchived: statusArchivedDark,
    success: "#34d399", // emerald-400
    warning: "#fbbf24", // amber-400
    danger: "#f87171", // red-400
  },
} as const;

/**
 * Life area color palette — 10 harmonious muted accents.
 *
 * Ordered for "choose from front": the first N colors are maximally distinguishable
 * (spread across hue); similar hues (e.g. second green, neutral) are toward the end.
 * New life areas get the first unused palette color in this order.
 *
 * USE ONLY FOR: section headers, activity card left border, life area badges.
 * DO NOT USE FOR: timeline dots, status dots, chips, summaries — use app palette.
 *
 * Each color provides:
 *   `accent`  — medium tone for headers, borders (accessible with white text)
 *   `tint`    — very light wash for card backgrounds, section highlights
 */
export const LifeAreaColors = [
  { name: "terra", accent: "#B85A3D", tint: "#F5EDEB" },   // 1 — rust/coral (warm)
  { name: "amber", accent: "#B08248", tint: "#F5F0E6" },   // 2 — golden (warm)
  { name: "sage", accent: "#5A7D5A", tint: "#EBF3EB" },   // 3 — green
  { name: "rose", accent: "#B86B7A", tint: "#F5EDEF" },   // 4 — dusty rose
  { name: "ocean", accent: "#4E7BA5", tint: "#EDF2F7" },  // 5 — blue
  { name: "lavender", accent: "#7A6BB8", tint: "#F0EDF7" }, // 6 — violet
  { name: "teal", accent: "#3E8B8B", tint: "#EBF3F3" },   // 7 — cyan-teal
  { name: "plum", accent: "#9B5A7A", tint: "#F3EDF0" },   // 8 — mauve
  { name: "forest", accent: "#2D5A3D", tint: "#E8F0EA" },  // 9 — dark green (similar to sage → later)
  { name: "slate", accent: "#5A6B7A", tint: "#EEF1F3" },  // 10 — blue-gray (neutral → end)
] as const;

/** Type for a single life area color entry */
export type LifeAreaColor = (typeof LifeAreaColors)[number];

/** Number of available life area colors */
export const LIFE_AREA_COLOR_COUNT = LifeAreaColors.length;

export default Colors;
