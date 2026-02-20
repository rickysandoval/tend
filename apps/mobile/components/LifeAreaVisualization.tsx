/**
 * Life area visualization as soft, overlapping circles.
 *
 * Renders SVG circles with partial opacity; labels are React Native Text
 * overlaid in pixel space so they render correctly on Android (SVG Text is
 * unreliable there). Tap navigates to life area detail.
 */

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { ResolvedLifeAreaColor } from "@/lib/life-areas";

export interface LifeAreaVisualizationItem {
  id: string | null;
  name: string;
  color: ResolvedLifeAreaColor;
  x: number;
  y: number;
  r: number;
  /** When true, circle is rendered as outline only (no fill) to indicate no recent touches. */
  empty?: boolean;
}

interface LifeAreaVisualizationProps {
  items: LifeAreaVisualizationItem[];
  onSelect: (id: string | null) => void;
  subtitle?: string;
  /** When set, shows a small filter icon (top-right) that opens the chart filter. */
  onFilterPress?: () => void;
  /** When true, shows a visual indicator on the filter button that a filter is applied. */
  filterActive?: boolean;
}

const DEFAULT_SUBTITLE = "Your continuity at a glance";
const EMPTY_MESSAGE = "Touch threads to see them here";


// ─── Circle rendering ─────────────────────────────────────────────────────
/** Opacity of circle fill (0 = transparent, 1 = solid). */
const FILL_OPACITY = 0.68;
/** Stroke width for empty (outline-only) circles, in viewBox units. */
const EMPTY_STROKE_WIDTH = 0.012;

// ─── Label layout (viewBox units unless noted) ───────────────────────────────
/** Approximate character width as a fraction of font size; used to estimate max chars per line in truncateToFit. */
const CHAR_WIDTH_RATIO = 0.54;
/** Fraction of circle diameter used as the horizontal label zone when placing text inside the circle. */
const LABEL_WIDTH_FRACTION = 0.86;
/** Readable minimum font size (viewBox units) for internal labels; allows short words (e.g. Music, Hobbies) to fit by scaling down. Long labels truncate with ellipsis. MIN_FONT_PX enforces a pixel floor. */
const FONT_MIN = 0.035;
/** Maximum font size for internal labels (clamped so text fits). */
const FONT_MAX = 0.20;
/** Circles with radius below this always get an external label (above/below); only larger circles try internal. */
const INSIDE_LABEL_MIN_R = 0.02;
/** Font size for external labels (above or below the circle). */
const EXTERNAL_FONT = 0.07;
/** Vertical gap between circle edge and an external label. */
const EXTERNAL_GAP = 0.04;
/** Padding added around content when computing the SVG viewBox bounds. */
const VB_PAD = 0.03;
/** Character shown when label text is truncated. */
const ELLIPSIS = "\u2026";
/** Min/max font size in pixels for the RN Text overlay (ensures readability after viewBox→pixel scaling). */
const MIN_FONT_PX = 10;
const MAX_FONT_PX = 24;

interface LabelInfo {
  text: string;
  fontSize: number;
  inside: boolean;
}

/** Whether an external label should go above or below the circle (by circle center vs viz midpoint). */
function externalLabelAbove(item: LifeAreaVisualizationItem, midY: number): boolean {
  return item.y >= midY;
}

/** ViewBox (vx, vy) to pixel position in the SVG container. */
function viewBoxToPixels(
  vx: number,
  vy: number,
  minX: number,
  top: number,
  widthX: number,
  height: number,
  svgWidth: number,
  svgHeight: number
): { x: number; y: number } {
  return {
    x: ((vx - minX) / widthX) * svgWidth,
    y: ((vy - top) / height) * svgHeight,
  };
}

/**
 * Truncate string to fit in a given width at the given font size (viewBox units).
 * Uses CHAR_WIDTH_RATIO; reserves one character for ellipsis when truncated.
 * Epsilon in floor avoids 4.999… → 4 so short words (e.g. Music, Hobbies) aren't truncated by rounding.
 */
function truncateToFit(
  text: string,
  fontSize: number,
  availableWidth: number
): string {
  const raw = availableWidth / (fontSize * CHAR_WIDTH_RATIO);
  const maxChars = Math.max(1, Math.floor(raw + 1e-9));
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return text.slice(0, 1) + ELLIPSIS;
  return text.slice(0, maxChars - 1) + ELLIPSIS;
}

/**
 * Determine label text, font size, and placement (inside circle vs external above/below).
 *
 * 1. Only very small circles (radius < INSIDE_LABEL_MIN_R) get an external label.
 * 2. Otherwise render the label inside the circle (including empty/outline-only circles).
 * 3. Font size is chosen to fit the label, clamped to FONT_MIN (readable) and FONT_MAX.
 * 4. If the label is too long to fit at the readable minimum, it is truncated with ellipsis inside the circle.
 */
function fitLabel(name: string, radius: number, _empty?: boolean): LabelInfo {
  const availableWidth = 2 * radius * LABEL_WIDTH_FRACTION;

  if (radius < INSIDE_LABEL_MIN_R) {
    const firstWord = name.split(/[\s\/\-]/)[0];
    const displayText = name.length > 12 ? firstWord : name;
    return {
      text: truncateToFit(displayText, EXTERNAL_FONT, Math.max(2 * radius, 0.25)),
      fontSize: EXTERNAL_FONT,
      inside: false,
    };
  }

  // Internal label: size font to fit, enforce readable minimum, truncate with ellipsis if needed
  const fitSize = availableWidth / (name.length * CHAR_WIDTH_RATIO);
  const fontSize = Math.max(FONT_MIN, Math.min(FONT_MAX, fitSize));
  const text = truncateToFit(name, fontSize, availableWidth);
  return { text, fontSize, inside: true };
}

export function LifeAreaVisualization({
  items,
  onSelect,
  subtitle = DEFAULT_SUBTITLE,
  onFilterPress,
  filterActive = false,
}: LifeAreaVisualizationProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const vizSize = Math.min(
    windowWidth - 2 * Spacing.screenPadding - 2 * Spacing.xs,
    Math.max(280, windowHeight * 0.40),
    360
  );

  if (items.length === 0) {
    return (
      <View style={styles.card}>
        {onFilterPress ? (
          <View style={styles.filterRow}>
            <View style={styles.filterSpacer} />
            <Pressable
              onPress={onFilterPress}
              style={[styles.filterButton, filterActive && styles.filterButtonActive]}
              accessibilityLabel={filterActive ? "Adjust chart (filter active)" : "Adjust chart"}
              accessibilityRole="button"
            >
              {filterActive ? (
                <View style={styles.filterBadge}>
                  <FontAwesome
                    name="sliders"
                    size={16}
                    color={Colors.light.tint}
                  />
                  <View style={styles.filterDot} />
                </View>
              ) : (
                <FontAwesome
                  name="sliders"
                  size={16}
                  color={Colors.light.textSecondary}
                />
              )}
            </Pressable>
          </View>
        ) : null}
        <Text style={styles.emptyMessage}>{EMPTY_MESSAGE}</Text>
      </View>
    );
  }

  // Compute labels up-front to account for external labels in viewBox bounds
  const labels = items.map((item) => fitLabel(item.name, item.r, item.empty));

  // Dynamic viewBox — tight to content so circles are centered in the SVG
  const minX = Math.min(...items.map((c) => c.x - c.r)) - VB_PAD;
  const maxX = Math.max(...items.map((c) => c.x + c.r)) + VB_PAD;
  const widthX = maxX - minX;

  const minMathY = Math.min(...items.map((c) => c.y - c.r));
  const maxMathY = items.reduce((m, c) => Math.max(m, c.y + c.r), 0); // math-Y top
  const midY = (minMathY + maxMathY) / 2;

  let extYTop = maxMathY;
  let extYBot = items.reduce((m, c) => Math.max(m, -(c.y - c.r)), 0);
  items.forEach((c, i) => {
    if (!labels[i].inside) {
      const above = externalLabelAbove(c, midY);
      if (above) {
        const labelTop = c.y + c.r + EXTERNAL_GAP + EXTERNAL_FONT * 1.2;
        extYTop = Math.max(extYTop, labelTop);
      } else {
        const labelBottom = -(c.y - c.r) + EXTERNAL_GAP + EXTERNAL_FONT * 1.2;
        extYBot = Math.max(extYBot, labelBottom);
      }
    }
  });

  const top = -(extYTop + VB_PAD);
  const height = extYTop + VB_PAD + extYBot + VB_PAD;

  // When content is small (low presence), expand the viewBox so circles don't fill the card
  // and wrongly suggest high presence. Content size ~1.2 or below gets expanded so it fills at most ~55% of the view.
  const CONTENT_SIZE_THRESHOLD = 1.2;
  const MAX_FILL_RATIO = 0.55;
  const contentSize = Math.max(widthX, height);
  let viewMinX = minX;
  let viewTop = top;
  let viewWidth = widthX;
  let viewHeight = height;
  if (contentSize > 0 && contentSize < CONTENT_SIZE_THRESHOLD) {
    const scale = 1 / MAX_FILL_RATIO;
    viewWidth = widthX * scale;
    viewHeight = height * scale;
    viewMinX = minX + (widthX / 2) * (1 - scale);
    viewTop = top + (height / 2) * (1 - scale);
  }
  const viewBox = `${viewMinX} ${viewTop} ${viewWidth} ${viewHeight}`;

  // Aspect ratio for the SVG container
  const aspectRatio = viewWidth / viewHeight;
  const svgWidth = vizSize;
  const svgHeight = vizSize / aspectRatio;

  // Convert label positions to pixels and font size to px for RN Text overlay
  const scaleX = svgWidth / viewWidth;
  const labelLayouts = items.map((item, i) => {
    const label = labels[i];
    const svgY = label.inside
      ? -item.y
      : externalLabelAbove(item, midY)
        ? -(item.y + item.r + EXTERNAL_GAP + EXTERNAL_FONT * 0.5)
        : -item.y + item.r + EXTERNAL_GAP + EXTERNAL_FONT * 0.5;
    const { x: px, y: py } = viewBoxToPixels(
      item.x,
      svgY,
      viewMinX,
      viewTop,
      viewWidth,
      viewHeight,
      svgWidth,
      svgHeight
    );
    const circleLabelWidth = 2 * item.r * scaleX * LABEL_WIDTH_FRACTION;
    // Cap pixel font so the label fits in the circle; never go below MIN_FONT_PX (long labels then get ellipsis at readable size)
    const maxFontPxForCircle = label.inside
      ? circleLabelWidth / (label.text.length * CHAR_WIDTH_RATIO * 1.1)
      : Infinity;
    const fontSizePx = Math.round(
      Math.max(
        MIN_FONT_PX,
        Math.min(MAX_FONT_PX, label.fontSize * scaleX, maxFontPxForCircle)
      )
    );
    // Inside labels: box wide enough for text so short words don't clip, but never exceed circle (long labels get RN ellipsis)
    const minWidthForText = Math.ceil(label.text.length * fontSizePx * CHAR_WIDTH_RATIO * 1.1);
    const boxSize = label.inside
      ? Math.min(circleLabelWidth, Math.max(40, minWidthForText))
      : 80;
    return {
      id: item.id,
      name: item.name,
      text: label.text,
      inside: label.inside,
      empty: item.empty === true,
      px,
      py,
      fontSizePx,
      boxSize,
    };
  });

  // Painter's order: largest behind, smallest on top
  const sortedIndices = items
    .map((_, i) => i)
    .sort((a, b) => items[b].r - items[a].r);

  return (
    <View style={styles.card}>
      {onFilterPress ? (
        <View style={styles.filterRow}>
          <View style={styles.filterSpacer} />
          <Pressable
            onPress={onFilterPress}
            style={[styles.filterButton, filterActive && styles.filterButtonActive]}
            accessibilityLabel={filterActive ? "Adjust chart (filter active)" : "Adjust chart"}
            accessibilityRole="button"
          >
            {filterActive ? (
              <View style={styles.filterBadge}>
                <FontAwesome
                  name="sliders"
                  size={16}
                  color={Colors.light.tint}
                />
                <View style={styles.filterDot} />
              </View>
            ) : (
              <FontAwesome
                name="sliders"
                size={16}
                color={Colors.light.textSecondary}
              />
            )}
          </Pressable>
        </View>
      ) : null}
      <View style={[styles.svgWrap, { width: svgWidth, height: svgHeight }]}>
        <Svg viewBox={viewBox} style={styles.svg}>
          {sortedIndices.map((i) => {
            const item = items[i];
            const outlineOnly = item.empty === true;
            return (
              <Circle
                key={item.id ?? item.name}
                cx={item.x}
                cy={-item.y}
                r={item.r}
                fill={outlineOnly ? "none" : item.color.accent}
                fillOpacity={outlineOnly ? 0 : FILL_OPACITY}
                stroke={outlineOnly ? item.color.accent : undefined}
                strokeWidth={outlineOnly ? EMPTY_STROKE_WIDTH : 0}
                strokeOpacity={outlineOnly ? 0.6 : undefined}
                onPress={() => onSelect(item.id)}
                accessible
                accessibilityLabel={item.name}
              />
            );
          })}
        </Svg>
        {/* Labels as RN Text so they render correctly on Android */}
        <View
          style={[styles.labelOverlay, { width: svgWidth, height: svgHeight }]}
          pointerEvents="box-none"
        >
          {labelLayouts.map((layout) => (
            <Pressable
              key={layout.id ?? layout.name}
              style={[
                styles.labelBox,
                {
                  left: layout.px - layout.boxSize / 2,
                  top: layout.py - layout.boxSize / 2,
                  width: layout.boxSize,
                  height: layout.boxSize,
                },
              ]}
              onPress={() => onSelect(layout.id)}
              accessibilityLabel={layout.name}
            >
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.labelText,
                  {
                    fontSize: layout.fontSizePx,
                    color: layout.inside
                      ? (layout.empty ? "#6b7280" : "#ffffff")
                      : Colors.light.textSecondary,
                    fontWeight: layout.inside ? "600" : "500",
                  },
                ]}
              >
                {layout.text}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius + 2,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.cardPadding,
    paddingBottom: Spacing.md,
    marginBottom: Spacing.sectionGap,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: Spacing.xs,
  },
  filterSpacer: {
    flex: 1,
  },
  filterButton: {
    padding: Spacing.xs,
  },
  filterButtonActive: {},
  filterBadge: {
    position: "relative",
  },
  filterDot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.light.tint,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  emptyMessage: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    paddingVertical: Spacing.lg,
    textAlign: "center",
  },
  svgWrap: {
    alignSelf: "center",
    marginTop: Spacing.sm,
  },
  svg: {
    width: "100%",
    height: "100%",
  },
  labelOverlay: {
    position: "absolute",
    left: 0,
    top: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  labelBox: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  labelText: {
    textAlign: "center",
    includeFontPadding: false,
  },
});
