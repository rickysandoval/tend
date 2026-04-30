/**
 * ShelfThreadCard — card for a shelf/idea thread with action buttons.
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
import type { Thread } from "@/lib/api/types";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { formatLastTouched } from "@/lib/thread-helpers";
import { useTransitionThread } from "@/hooks/use-threads";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { setFirstTouchRecorded } from "@/lib/onboarding-storage";
import type { ResolvedLifeAreaColor } from "@/lib/life-areas";

interface ShelfThreadCardProps {
  thread: Thread;
  /** Life area color for left accent strip (when grouped) */
  accentColor?: ResolvedLifeAreaColor;
  onMutationError?: (message: string) => void;
  /** Opens the Log touch sheet for this thread (date/time/note). */
  onOpenLogSheet?: () => void;
  /** Override last-touched timestamp for display (e.g. after applying reset date). */
  effectiveLastTouchedAt?: string | undefined | null;
}

export function ShelfThreadCard({
  thread,
  accentColor,
  onMutationError,
  onOpenLogSheet,
  effectiveLastTouchedAt,
}: ShelfThreadCardProps) {
  const router = useRouter();
  const transitionMutation = useTransitionThread();
  const touchpointMutation = useCreateTouchpoint();

  const handlePromote = () => {
    transitionMutation.mutate(
      { id: thread.id, body: { toState: "active" } },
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
        threadId: thread.id,
        timestamp: new Date().toISOString(),
        source: "mva",
      },
      {
        onSuccess: () => setFirstTouchRecorded(),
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
      onPress={() => router.push(`/thread/${thread.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`View ${thread.name}`}
      dataSet={{ component: "ShelfThreadCard", thread: thread.name }}
    >
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {thread.name}
        </Text>
      </View>
      <Text style={styles.lastTouched}>
        {effectiveLastTouchedAt
          ? formatLastTouched(effectiveLastTouchedAt)
          : "New"}
      </Text>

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
          accessibilityLabel={`Promote ${thread.name} to active`}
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
          accessibilityLabel={`Quick touch for ${thread.name}`}
        >
          <FontAwesome name="hand-o-up" size={12} color={Colors.light.success} />
          <Text style={styles.touchText}>
            {isTouching ? "Logging…" : "Quick touch"}
          </Text>
        </Pressable>

        {onOpenLogSheet ? (
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.logButton,
              pressed && styles.actionPressed,
            ]}
            onPress={onOpenLogSheet}
            accessibilityRole="button"
            accessibilityLabel={`Log touch with date and note for ${thread.name}`}
          >
            <Text style={styles.logText}>Log</Text>
          </Pressable>
        ) : null}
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
  logButton: {
    paddingHorizontal: Spacing.sm,
  },
  logText: {
    ...Typography.caption,
    fontWeight: "500",
    color: Colors.light.tint,
  },
});
