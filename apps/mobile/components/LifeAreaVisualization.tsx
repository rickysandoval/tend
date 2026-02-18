/**
 * Life area visualization as soft, overlapping circles.
 *
 * Renders SVG circles with partial opacity that gently overlap, creating a
 * warm watercolor-like cluster. Tap navigates to life area detail.
 * Uses existing life area accent colors; no numbers on shapes.
 */

import { View, Text, StyleSheet, Platform, useWindowDimensions } from "react-native";
import Svg, { Circle, Text as SvgText } from "react-native-svg";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { LifeAreaColor } from "@/constants/Colors";

export interface LifeAreaVisualizationItem {
  id: string | null;
  name: string;
  color: LifeAreaColor;
  x: number;
  y: number;
  r: number;
}

interface LifeAreaVisualizationProps {
  items: LifeAreaVisualizationItem[];
  onSelect: (id: string | null) => void;
  subtitle?: string;
}

const DEFAULT_SUBTITLE = "Your continuity at a glance";
const EMPTY_MESSAGE = "Touch activities to see them here";

/** Match the system sans-serif used by the rest of the app. */
const FONT_FAMILY = Platform.select({
  ios: "System",
  android: "sans-serif",
  default:
    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
});

const FILL_OPACITY = 0.68;
const CHAR_WIDTH_RATIO = 0.54;
const LABEL_WIDTH_FRACTION = 0.78;
const FONT_MIN = 0.09;
const FONT_MAX = 0.15;
/** Circles below this radius get an external label instead of internal. */
const INSIDE_LABEL_MIN_R = 0.22;
/** Font size for external (below-circle) labels in viewBox units. */
const EXTERNAL_FONT = 0.07;
/** Gap between circle edge and external label. */
const EXTERNAL_GAP = 0.04;
const VB_PAD = 0.03;

/** Vertical offset (em) to visually center text. alignmentBaseline is unreliable on Android. */
const DY_CENTER_EM = Platform.select({
  android: "0.38em",
  default: "0.35em",
});
/** Extra bottom padding in viewBox to accommodate external labels. */
const VB_PAD_BOTTOM_EXTRA = 0.12;

interface LabelInfo {
  text: string;
  fontSize: number;
  inside: boolean;
  /** Width in viewBox units for textLength (keeps text on one line on Android). */
  textLength: number;
}

/**
 * Determine label text, font size, and placement (inside or below the circle).
 * Every circle gets a label — large ones inside, small ones below.
 */
function fitLabel(name: string, radius: number): LabelInfo {
  const availableWidth = 2 * radius * LABEL_WIDTH_FRACTION;

  if (radius >= INSIDE_LABEL_MIN_R) {
    // Try full name inside
    const fullSize = availableWidth / (name.length * CHAR_WIDTH_RATIO);
    if (fullSize >= FONT_MIN) {
      return {
        text: name,
        fontSize: Math.min(FONT_MAX, fullSize),
        inside: true,
        textLength: availableWidth,
      };
    }

    // Try first word inside
    const firstWord = name.split(/[\s\/\-]/)[0];
    if (firstWord.length < name.length) {
      const wordSize = availableWidth / (firstWord.length * CHAR_WIDTH_RATIO);
      if (wordSize >= FONT_MIN) {
        return {
          text: firstWord,
          fontSize: Math.min(FONT_MAX, wordSize),
          inside: true,
          textLength: availableWidth,
        };
      }
    }
  }

  // External label below the circle — use first word for long names
  const firstWord = name.split(/[\s\/\-]/)[0];
  const displayText = name.length > 12 ? firstWord : name;
  const externalWidth = Math.max(2 * radius, 0.25);
  return {
    text: displayText,
    fontSize: EXTERNAL_FONT,
    inside: false,
    textLength: externalWidth,
  };
}

export function LifeAreaVisualization({
  items,
  onSelect,
  subtitle = DEFAULT_SUBTITLE,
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
        <Text style={styles.emptyMessage}>{EMPTY_MESSAGE}</Text>
      </View>
    );
  }

  // Compute labels up-front to account for external labels in viewBox bounds
  const labels = items.map((item) => fitLabel(item.name, item.r));

  // Dynamic viewBox — tight to content so circles are centered in the SVG
  const minX = Math.min(...items.map((c) => c.x - c.r)) - VB_PAD;
  const maxX = Math.max(...items.map((c) => c.x + c.r)) + VB_PAD;
  const widthX = maxX - minX;

  const extYTop = items.reduce((m, c) => Math.max(m, c.y + c.r), 0); // math-Y top
  let extYBot = items.reduce((m, c) => Math.max(m, -(c.y - c.r)), 0); // math-Y bottom → SVG positive
  items.forEach((c, i) => {
    if (!labels[i].inside) {
      const labelBottom = -(c.y - c.r) + EXTERNAL_GAP + EXTERNAL_FONT * 1.2;
      extYBot = Math.max(extYBot, labelBottom);
    }
  });

  const top = -(extYTop + VB_PAD);
  const height = extYTop + VB_PAD + extYBot + VB_PAD;
  const viewBox = `${minX} ${top} ${widthX} ${height}`;

  // Aspect ratio for the SVG container
  const aspectRatio = widthX / height;
  const svgWidth = vizSize;
  const svgHeight = vizSize / aspectRatio;

  // Painter's order: largest behind, smallest on top
  const sortedIndices = items
    .map((_, i) => i)
    .sort((a, b) => items[b].r - items[a].r);

  return (
    <View style={styles.card}>
      <View style={[styles.svgWrap, { width: svgWidth, height: svgHeight }]}>
        <Svg viewBox={viewBox} style={styles.svg}>
          {sortedIndices.map((i) => {
            const item = items[i];
            return (
              <Circle
                key={item.id ?? item.name}
                cx={item.x}
                cy={-item.y}
                r={item.r}
                fill={item.color.accent}
                fillOpacity={FILL_OPACITY}
                onPress={() => onSelect(item.id)}
                accessible
                accessibilityLabel={item.name}
              />
            );
          })}
          {sortedIndices.map((i) => {
            const item = items[i];
            const label = labels[i];

            if (label.inside) {
              return (
                <SvgText
                  key={`lbl-${item.id ?? item.name}`}
                  x={item.x}
                  y={-item.y}
                  dy={DY_CENTER_EM}
                  textAnchor="middle"
                  fontSize={label.fontSize}
                  fontFamily={FONT_FAMILY}
                  fill="#ffffff"
                  fillOpacity={0.9}
                  fontWeight="600"
                  textLength={label.textLength}
                  lengthAdjust="spacingAndGlyphs"
                  onPress={() => onSelect(item.id)}
                >
                  {label.text}
                </SvgText>
              );
            }

            // External label below the circle
            return (
              <SvgText
                key={`lbl-${item.id ?? item.name}`}
                x={item.x}
                y={-item.y + item.r + EXTERNAL_GAP + EXTERNAL_FONT * 0.5}
                dy={DY_CENTER_EM}
                textAnchor="middle"
                fontSize={EXTERNAL_FONT}
                fontFamily={FONT_FAMILY}
                fill={Colors.light.textSecondary}
                fontWeight="500"
                textLength={label.textLength}
                lengthAdjust="spacingAndGlyphs"
                onPress={() => onSelect(item.id)}
              >
                {label.text}
              </SvgText>
            );
          })}
        </Svg>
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
});
