/**
 * ShelfActivityCard — card for a shelf/idea activity with action buttons.
 *
 * Actions:
 *  - Navigate to detail (tap card)
 *  - Promote to active (transition button)
 *  - Quick touch (log touchpoint without activating)
 *
 * When used in ShelfLifeAreaSection, accentColor provides the life area accent strip.
 */

import { Pressable, Text, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Activity } from "@tldr/domain";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { formatLastTouched } from "@/lib/activity-helpers";
import { useTransitionActivity } from "@/hooks/use-activities";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import type { ResolvedLifeAreaColor } from "@/lib/life-areas";

interface ShelfActivityCardProps {
  activity: Activity;
  /** Life area color for left accent strip (when grouped) */
  accentColor?: ResolvedLifeAreaColor;
  onMutationError?: (message: string) => void;
}

export function ShelfActivityCard({
  activity,
  accentColor,
  onMutationError,
}: ShelfActivityCardProps) {
  const router = useRouter();
  const transitionMutation = useTransitionActivity();
  const touchpointMutation = useCreateTouchpoint();

  const handlePromote = () => {
    transitionMutation.mutate(
      { id: activity.id, body: { toState: "active" } },
      {
        onError: (error) => {
          onMutationError?.(error.message);
        },
      }
    );
  };

  const handleQuickTouch = () => {
    touchpointMutation.mutate(
      {
        activityId: activity.id,
        timestamp: new Date().toISOString(),
        source: "mva",
      },
      {
        onError: (error) => {
          onMutationError?.(error.message);
        },
      }
    );
  };

  const isPromoting = transitionMutation.isPending;
  const isTouching = touchpointMutation.isPending;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        accentColor && { borderLeftWidth: 3, borderLeftColor: accentColor.accent },
        pressed && styles.cardPressed,
      ]}
      onPress={() => router.push(`/thread/${activity.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`View ${activity.name}`}
      dataSet={{ component: "ShelfActivityCard", activity: activity.name }}
    >
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {activity.name}
        </Text>
      </View>
      <Text style={styles.lastTouched}>
        {activity.lastTouchedAt ? formatLastTouched(activity.lastTouchedAt) : "New"}
      </Text>

      {/* Action row */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.promoteButton,
            pressed && styles.actionPressed,
          ]}
          onPress={handlePromote}
          disabled={isPromoting}
          accessibilityRole="button"
          accessibilityLabel={`Promote ${activity.name} to active`}
        >
          <FontAwesome name="arrow-up" size={12} color={Colors.light.tint} />
          <Text style={styles.promoteText}>
            {isPromoting ? "Activating…" : "Activate"}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.touchButton,
            pressed && styles.actionPressed,
          ]}
          onPress={handleQuickTouch}
          disabled={isTouching}
          accessibilityRole="button"
          accessibilityLabel={`Log touch for ${activity.name}`}
        >
          <FontAwesome name="hand-o-up" size={12} color={Colors.light.success} />
          <Text style={styles.touchText}>
            {isTouching ? "Logging…" : "Log Touch"}
          </Text>
        </Pressable>
      </View>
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
  cardPressed: {
    opacity: 0.7,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  name: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flex: 1,
  },
  lastTouched: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginBottom: Spacing.md,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.badgeRadius,
    gap: Spacing.sm,
  },
  actionPressed: {
    opacity: 0.6,
  },
  promoteButton: {
    backgroundColor: `${Colors.light.tint}15`,
    borderWidth: 1,
    borderColor: `${Colors.light.tint}30`,
  },
  promoteText: {
    ...Typography.caption,
    fontWeight: "500",
    color: Colors.light.tint,
  },
  touchButton: {
    backgroundColor: `${Colors.light.success}15`,
    borderWidth: 1,
    borderColor: `${Colors.light.success}30`,
  },
  touchText: {
    ...Typography.caption,
    fontWeight: "500",
    color: Colors.light.success,
  },
});
