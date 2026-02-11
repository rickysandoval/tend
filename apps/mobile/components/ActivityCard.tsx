/**
 * ActivityCard — presentational component for a single activity in a list.
 * Displays name, last-touched time, and optionally a life area accent strip.
 * Tapping navigates to the activity detail screen.
 *
 * When rendered inside a LifeAreaSection (showLifeAreaAccent=false, the default
 * inside grouped contexts), the category badge is omitted since the section
 * header already conveys the grouping. Pass showCategory=true to show it.
 */

import { Pressable, Text, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import type { Activity } from "@tldr/domain";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { getLifeAreaColor } from "@/lib/life-areas";
import { formatLastTouched } from "@/lib/activity-helpers";
import type { LifeAreaColor } from "@/constants/Colors";

interface ActivityCardProps {
  activity: Activity;
  /** Show a left accent strip using the activity's life area color */
  accentColor?: LifeAreaColor;
  /** Show category badge (default: true for standalone use) */
  showCategory?: boolean;
  /** Visual dimming for gently inactive activities */
  dimmed?: boolean;
}

export function ActivityCard({
  activity,
  accentColor,
  showCategory = true,
  dimmed = false,
}: ActivityCardProps) {
  const router = useRouter();

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        accentColor && { borderLeftWidth: 3, borderLeftColor: accentColor.accent },
        dimmed && styles.cardDimmed,
        pressed && styles.cardPressed,
      ]}
      onPress={() => router.push(`/activity/${activity.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`View ${activity.name}`}
      dataSet={{ component: "ActivityCard", activity: activity.name }}
    >
      <View style={styles.row}>
        <Text style={[styles.name, dimmed && styles.nameDimmed]} numberOfLines={1}>
          {activity.name}
        </Text>
        {showCategory && activity.category ? (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{activity.category}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.lastTouched}>
        {activity.lastTouchedAt ? formatLastTouched(activity.lastTouchedAt) : "New"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.itemGap,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardDimmed: {
    opacity: 0.7,
    backgroundColor: Colors.light.background,
  },
  cardPressed: {
    opacity: 0.7,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  name: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  nameDimmed: {
    color: Colors.light.textSecondary,
  },
  categoryBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Spacing.badgeRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  categoryText: {
    ...Typography.metadata,
    color: Colors.light.textSecondary,
  },
  lastTouched: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
});
