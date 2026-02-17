/**
 * ShelfLifeAreaSection — collapsible section for shelf/idea activities by life area.
 *
 * Colored header + ShelfActivityCards. Simpler than LifeAreaSection (no quiet-activity prompts).
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { formatLastTouched } from "@/lib/activity-helpers";
import { ShelfActivityCard } from "./ShelfActivityCard";
import type { LifeAreaGroup } from "@/lib/life-areas";

interface ShelfLifeAreaSectionProps {
  area: LifeAreaGroup;
  expanded: boolean;
  onToggle: () => void;
  onMutationError?: (message: string) => void;
  onNavigate?: (lifeAreaId: string) => void;
}

export function ShelfLifeAreaSection({
  area,
  expanded,
  onToggle,
  onMutationError,
  onNavigate,
}: ShelfLifeAreaSectionProps) {
  const mostRecentTouch = area.activities.reduce<string | undefined>(
    (latest, a) => {
      if (!a.lastTouchedAt) return latest;
      if (!latest || a.lastTouchedAt > latest) return a.lastTouchedAt;
      return latest;
    },
    undefined
  );
  const areaLastTouched = mostRecentTouch
    ? formatLastTouched(mostRecentTouch)
    : undefined;

  return (
    <View style={styles.container} dataSet={{ component: "ShelfLifeAreaSection", area: area.name }}>
      <Pressable
        style={styles.header}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${expanded ? "Collapse" : "Expand"} ${area.name} section`}
        accessibilityState={{ expanded }}
      >
        <View
          style={[styles.accentStrip, { backgroundColor: area.color.accent }]}
        />
        <View style={styles.headerContent}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerLeft}>
              {onNavigate && area.id ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    onNavigate(area.id!);
                  }}
                  accessibilityRole="link"
                  accessibilityLabel={`View ${area.name} life area`}
                  hitSlop={4}
                >
                  <Text
                    style={[styles.areaName, styles.areaNameLink]}
                    numberOfLines={1}
                  >
                    {area.name}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.areaName} numberOfLines={1}>
                  {area.name}
                </Text>
              )}
              {areaLastTouched ? (
                <Text style={styles.recencyLabel}> · {areaLastTouched}</Text>
              ) : null}
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.countBadge}>{area.activityCount}</Text>
              <FontAwesome
                name={expanded ? "chevron-down" : "chevron-right"}
                size={12}
                color={Colors.light.textMuted}
              />
            </View>
          </View>
          <Text style={styles.headerMeta}>
            {area.activityCount} {area.activityCount === 1 ? "idea" : "ideas"}
          </Text>
        </View>
      </Pressable>

      {expanded ? (
        <View style={styles.cardList}>
          {area.activities.map((activity) => (
            <ShelfActivityCard
              key={activity.id}
              activity={activity}
              accentColor={area.color}
              onMutationError={onMutationError}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
    borderRadius: Spacing.cardRadius,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  accentStrip: {
    width: 4,
  },
  headerContent: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "baseline",
    flex: 1,
    marginRight: Spacing.sm,
  },
  areaName: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flexShrink: 1,
  },
  areaNameLink: {},
  recencyLabel: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    flexShrink: 0,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  countBadge: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
  headerMeta: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
  cardList: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
});
