/**
 * Design tokens — single import point for the Tend design system.
 *
 * Usage:
 *   import { Colors, Typography, Spacing, LifeAreaColors } from '@/constants';
 *
 * All tokens are importable from this barrel file.
 */

export { default as Colors, LifeAreaColors, LIFE_AREA_COLOR_COUNT } from "./Colors";
export type { LifeAreaColor } from "./Colors";
export { Typography } from "./Typography";
export { Spacing } from "./Spacing";
