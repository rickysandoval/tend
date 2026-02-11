/**
 * ShelfActivityCard — card for a shelf/idea activity with action buttons.
 *
 * Actions:
 *  - Navigate to detail (tap card)
 *  - Promote to active (transition button)
 *  - Quick touch (log touchpoint without activating)
 */

import { Pressable, Text, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Activity } from "@tldr/domain";

import Colors from "@/constants/Colors";
import { formatLastTouched } from "@/lib/activity-helpers";
import { useTransitionActivity } from "@/hooks/use-activities";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";

interface ShelfActivityCardProps {
  activity: Activity;
  onMutationError?: (message: string) => void;
}

export function ShelfActivityCard({ activity, onMutationError }: ShelfActivityCardProps) {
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
        source: "manual",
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
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => router.push(`/activity/${activity.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`View ${activity.name}`}
      dataSet={{ component: "ShelfActivityCard", activity: activity.name }}
    >
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {activity.name}
        </Text>
        {activity.category ? (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{activity.category}</Text>
          </View>
        ) : null}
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
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardPressed: {
    opacity: 0.7,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  categoryText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  lastTouched: {
    fontSize: 13,
    color: Colors.light.textMuted,
    marginBottom: 12,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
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
    fontSize: 13,
    fontWeight: "500",
    color: Colors.light.tint,
  },
  touchButton: {
    backgroundColor: `${Colors.light.success}15`,
    borderWidth: 1,
    borderColor: `${Colors.light.success}30`,
  },
  touchText: {
    fontSize: 13,
    fontWeight: "500",
    color: Colors.light.success,
  },
});
