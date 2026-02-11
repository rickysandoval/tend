/**
 * Color tokens for the TLDR app.
 * Calm palette: soft neutrals with subtle accent for active states.
 */

const tintColorLight = "#2563eb"; // blue-600
const tintColorDark = "#93c5fd"; // blue-300

export default {
  light: {
    text: "#111827", // gray-900
    textSecondary: "#6b7280", // gray-500
    textMuted: "#9ca3af", // gray-400
    background: "#fafafa", // gray-50
    surface: "#ffffff",
    tint: tintColorLight,
    tabIconDefault: "#9ca3af",
    tabIconSelected: tintColorLight,
    border: "#e5e7eb", // gray-200
    success: "#059669", // emerald-600
    warning: "#d97706", // amber-600
  },
  dark: {
    text: "#f9fafb", // gray-50
    textSecondary: "#9ca3af", // gray-400
    textMuted: "#6b7280", // gray-500
    background: "#111827", // gray-900
    surface: "#1f2937", // gray-800
    tint: tintColorDark,
    tabIconDefault: "#6b7280",
    tabIconSelected: tintColorDark,
    border: "#374151", // gray-700
    success: "#34d399", // emerald-400
    warning: "#fbbf24", // amber-400
  },
} as const;
