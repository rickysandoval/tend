/**
 * Spacing constants for the TLDR app.
 *
 * Provides consistent spacing at three levels:
 *   - Base scale: generic spacing primitives (xs through xxxl)
 *   - Zone spacing: distinct breathing room for hero, content, and admin zones
 *   - Screen layout: padding and margins for screen-level structure
 *
 * The zone system supports the Phase 8 detail screen redesign:
 *   Hero zone    → generous spacing, emotional anchor
 *   Content zone → standard spacing for daily interactions
 *   Admin zone   → compact spacing for infrequent operations
 *
 * Usage:
 *   import { Spacing } from '@/constants';
 *   { padding: Spacing.md, marginBottom: Spacing.sectionGap }
 */

export const Spacing = {
  // ─── Base Scale ──────────────────────────────────
  /** 4px — minimal spacing, icon offsets */
  xs: 4,
  /** 8px — tight spacing, inline elements */
  sm: 8,
  /** 12px — standard inner padding, form gaps */
  md: 12,
  /** 16px — card padding, element spacing */
  lg: 16,
  /** 20px — screen horizontal padding */
  xl: 20,
  /** 24px — section internal spacing */
  xxl: 24,
  /** 32px — major zone gaps */
  xxxl: 32,

  // ─── Screen Layout ──────────────────────────────
  /** Horizontal padding for all screens */
  screenPadding: 20,
  /** Bottom padding to clear FAB and safe area */
  screenBottomPadding: 100,

  // ─── Section Gaps ──────────────────────────────
  /** Gap between items within a section */
  itemGap: 10,
  /** Gap between a section header and its content */
  sectionHeaderGap: 12,
  /** Gap between major sections on a screen */
  sectionGap: 28,

  // ─── Zone Spacing (Detail Screen Layers) ──────
  /** Hero zone vertical padding — generous, emotional anchor */
  heroVerticalPadding: 32,
  /** Primary zone vertical padding — prominent daily interaction */
  primaryVerticalPadding: 24,
  /** Depth zone vertical padding — explorable content */
  depthVerticalPadding: 20,
  /** Admin zone vertical padding — compact, intentional access */
  adminVerticalPadding: 16,
  /** Gap between major zones on the detail screen */
  zoneGap: 32,

  // ─── Card / Surface ──────────────────────────────
  /** Standard card inner padding */
  cardPadding: 16,
  /** Card border radius */
  cardRadius: 14,
  /** Badge inner horizontal padding */
  badgePaddingH: 10,
  /** Badge inner vertical padding */
  badgePaddingV: 4,
  /** Badge border radius */
  badgeRadius: 12,
} as const;
