/**
 * Circle visualization driven by the thread-activity-weights algorithm.
 *
 * Takes ThreadCircle[] (pixel radii from computeThreadCircles) plus display
 * metadata (name, color), packs them via circle-packing, and renders SVG
 * circles with RN Text labels.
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
import { packAbsolute } from "@/lib/pack-absolute";
import type { ResolvedLifeAreaColor } from "@/lib/life-areas";

export interface ActivityCircleItem {
  id: string;
  name: string;
  color: ResolvedLifeAreaColor;
  radius: number;
  score: number;
  blended: number;
}

interface ActivityCircleVizProps {
  items: ActivityCircleItem[];
  onSelect?: (id: string) => void;
  subtitle?: string;
  /** The algorithm's maxRadius config — used as the reference for absolute sizing. */
  maxConfigRadius?: number;
  /** Gap between circles in pixels. */
  padding?: number;
  /** When set, shows a small filter icon (top-right) that opens the chart filter. */
  onFilterPress?: () => void;
  /** When true, shows a visual indicator on the filter button that a filter is applied. */
  filterActive?: boolean;
}

const FILL_OPACITY = 0.68;
const CHAR_WIDTH_RATIO = 0.54;
const LABEL_WIDTH_FRACTION = 0.86;
const VB_PAD = 0.03;
const MIN_FONT_PX = 10;
const MAX_FONT_PX = 22;
const ELLIPSIS = "\u2026";
const REFERENCE_CIRCLE_COLOR = "#f0f0f0";

function truncateToFit(text: string, fontPx: number, widthPx: number): string {
  const maxChars = Math.max(1, Math.floor(widthPx / (fontPx * CHAR_WIDTH_RATIO) + 1e-9));
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return text.slice(0, 1) + ELLIPSIS;
  return text.slice(0, maxChars - 1) + ELLIPSIS;
}

export function ActivityCircleViz({
  items,
  onSelect,
  subtitle,
  maxConfigRadius = 80,
  padding = 2,
  onFilterPress,
  filterActive = false,
}: ActivityCircleVizProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const vizSize = Math.min(
    windowWidth - 2 * Spacing.screenPadding,
    Math.max(280, windowHeight * 0.45),
    400,
  );

  const filterButton = onFilterPress ? (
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
            <FontAwesome name="sliders" size={16} color={Colors.light.tint} />
            <View style={styles.filterDot} />
          </View>
        ) : (
          <FontAwesome name="sliders" size={16} color={Colors.light.textSecondary} />
        )}
      </Pressable>
    </View>
  ) : null;

  if (items.length === 0) {
    return (
      <View style={styles.card}>
        {filterButton}
        <Text style={styles.emptyMessage}>No threads to show</Text>
      </View>
    );
  }

  // Pack directly in pixel space — packAbsolute preserves input radii exactly.
  const rawPacked = packAbsolute(
    items.map((it) => it.radius),
    padding,
  );

  // Content bound for dynamic viewBox sizing
  const contentBound = Math.max(
    ...rawPacked.map((c) => Math.sqrt(c.x * c.x + c.y * c.y) + c.r),
    0.01,
  );

  // Reference circle: fixed size representing "fully active" scale anchor.
  const REF_RADIUS = maxConfigRadius * 1.8;

  // ViewBox: fits whichever is larger — the content or the reference circle.
  // Content is never shrunk. If circles extend past the reference, the viewBox
  // grows to accommodate them (the reference circle just sits behind).
  const packed = rawPacked;
  const vbExtent = Math.max(contentBound - 10, REF_RADIUS);
  const vbW = vbExtent * 2;
  const vbH = vbExtent * 2;

  const svgWidth = vizSize;
  const svgHeight = vizSize;
  const scaleX = svgWidth / vbW;

  const viewBox = `${-vbExtent} ${-vbExtent} ${vbW} ${vbH}`;

  // Painter's order: largest behind
  const sortedIndices = items
    .map((_, i) => i)
    .sort((a, b) => packed[b].r - packed[a].r);

  // Compute labels in pixel space
  const labelLayouts = items.map((item, i) => {
    const c = packed[i];
    const px = ((c.x + vbExtent) / vbW) * svgWidth;
    const py = ((c.y + vbExtent) / vbH) * svgHeight;
    const circlePxR = c.r * scaleX;
    const labelWidthPx = 2 * circlePxR * LABEL_WIDTH_FRACTION;
    const fitSize = labelWidthPx / (item.name.length * CHAR_WIDTH_RATIO);
    const fontPx = Math.round(Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, fitSize)));
    const text = truncateToFit(item.name, fontPx, labelWidthPx);
    return { px, py, fontPx, text, boxSize: Math.max(40, labelWidthPx) };
  });

  return (
    <View style={styles.card}>
      {filterButton}
      <View style={[styles.svgWrap, { width: svgWidth, height: svgHeight }]}>
        <Svg viewBox={viewBox} style={styles.svg}>
          {/* Reference circle — fixed visual scale anchor, independent of content */}
          <Circle
            cx={0}
            cy={0}
            r={REF_RADIUS}
            fill={REFERENCE_CIRCLE_COLOR}
            fillOpacity={1}
          />
          {sortedIndices.map((i) => {
            const item = items[i];
            const c = packed[i];
            const isEmpty = item.radius <= 0 || item.blended === 0;
            return (
              <Circle
                key={item.id}
                cx={c.x}
                cy={c.y}
                r={c.r}
                fill={isEmpty ? "none" : item.color.accent}
                fillOpacity={isEmpty ? 0 : FILL_OPACITY}
                stroke={isEmpty ? item.color.accent : undefined}
                strokeWidth={isEmpty ? 1 : 0}
                strokeOpacity={isEmpty ? 0.5 : undefined}
                onPress={() => onSelect?.(item.id)}
                accessible
                accessibilityLabel={item.name}
              />
            );
          })}
        </Svg>
        <View
          style={[styles.labelOverlay, { width: svgWidth, height: svgHeight }]}
          pointerEvents="box-none"
        >
          {labelLayouts.map((layout, i) => (
            <Pressable
              key={items[i].id}
              style={[
                styles.labelBox,
                {
                  left: layout.px - layout.boxSize / 2,
                  top: layout.py - layout.boxSize / 2,
                  width: layout.boxSize,
                  height: layout.boxSize,
                },
              ]}
              onPress={() => onSelect?.(items[i].id)}
              accessibilityLabel={items[i].name}
            >
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.labelText,
                  {
                    fontSize: layout.fontPx,
                    color: items[i].blended === 0 ? "#6b7280" : "#ffffff",
                    fontWeight: "600",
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
    paddingHorizontal: Spacing.xs,
    paddingTop: 0,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sectionGap,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: Spacing.xs,
    paddingTop: Spacing.xs,
    paddingHorizontal: Spacing.xs,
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
  emptyMessage: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    paddingVertical: Spacing.lg,
    textAlign: "center",
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  svgWrap: {
    alignSelf: "center",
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
