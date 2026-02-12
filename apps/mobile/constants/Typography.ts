/**
 * Typography scale for the Tend app.
 *
 * Four distinct levels creating visible rhythm:
 *   - Hero: Activity names on detail screen, emotional anchor
 *   - Title: Screen headings ("Your Continuity")
 *   - Section: Section headers within screens
 *   - Body: Standard content text
 *   - Caption: Secondary information (timestamps, hints)
 *   - Metadata: Badges, labels, tiny contextual text
 *   - Overline: Uppercase section labels (e.g., "THIS WEEK")
 *
 * Usage:
 *   import { Typography } from '@/constants';
 *   <Text style={Typography.hero}>Guitar</Text>
 */

import { TextStyle } from "react-native";

export const Typography = {
  /** Large display text — activity names in hero zone, emotional anchor */
  hero: {
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 38,
    letterSpacing: -0.5,
  } as TextStyle,

  /** Screen-level headings — "Your Continuity", screen titles */
  title: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 30,
    letterSpacing: -0.3,
  } as TextStyle,

  /** Section headers within a screen — "Recently Active", "Current Objectives" */
  sectionHeader: {
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 24,
    letterSpacing: 0,
  } as TextStyle,

  /** Standard body text — descriptions, form labels */
  body: {
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
  } as TextStyle,

  /** Emphasized body text — activity names in cards, bold inline */
  bodyEmphasis: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  } as TextStyle,

  /** Secondary text — timestamps, hints, subheadings */
  caption: {
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
  } as TextStyle,

  /** Small text — badges, state labels, metadata */
  metadata: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
  } as TextStyle,

  /** Uppercase label — "THIS WEEK", section overlines */
  overline: {
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  } as TextStyle,
} as const;
