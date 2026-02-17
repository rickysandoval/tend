/**
 * QuietActivityPromptCard — subtly distinguished card for gently inactive activities.
 *
 * Looks almost identical to a normal ActivityCard with two gentle differences:
 *   - Soft tinted border instead of the standard gray
 *   - A small quick-touch icon on the right edge
 *
 * Tapping the card navigates to activity detail (same as ActivityCard).
 * Tapping the icon records a quick touch (source: "mva").
 *
 * No prompts, no multi-button layouts, no inline note — just calm presence.
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Activity } from "@tldr/domain";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { formatLastTouched } from "@/lib/activity-helpers";

interface QuietActivityPromptCardProps {
  activity: Activity;
  onQuickTouch: (activityId: string, note: string | undefined) => void;
  onDismiss: (activityId: string) => void;
  isMutating?: boolean;
}

export function QuietActivityPromptCard({
  activity,
  onQuickTouch,
  onDismiss,
  isMutating,
}: QuietActivityPromptCardProps) {
  const router = useRouter();

  return (
    <View
      style={styles.card}
      dataSet={{ component: "QuietActivityPromptCard", activity: activity.name }}
    >
      {/* Card body — tappable, navigates to detail */}
      <Pressable
        style={({ pressed }) => [
          styles.body,
          pressed && styles.bodyPressed,
        ]}
        onPress={() => router.push(`/thread/${activity.id}`)}
        onLongPress={() => onDismiss(activity.id)}
        delayLongPress={400}
        accessibilityRole="button"
        accessibilityLabel={`View ${activity.name}. Long press to dismiss.`}
      >
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {activity.name}
          </Text>
        </View>
        <Text style={styles.lastTouched}>
          {activity.lastTouchedAt
            ? formatLastTouched(activity.lastTouchedAt)
            : "New"}
        </Text>
      </Pressable>

      {/* Quick-touch icon — single calm action */}
      <Pressable
        style={({ pressed }) => [
          styles.touchBtn,
          pressed && styles.touchBtnPressed,
          isMutating && styles.touchBtnDisabled,
        ]}
        onPress={() => onQuickTouch(activity.id, undefined)}
        disabled={isMutating}
        accessibilityRole="button"
        accessibilityLabel={`Quick touch ${activity.name}`}
        hitSlop={8}
      >
        <FontAwesome
          name="circle-o"
          size={18}
          color={Colors.light.tint}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.tint + "30",
    marginBottom: Spacing.itemGap,
    overflow: "hidden",
  },

  // ─── Card Body (tappable → detail) ────────────
  body: {
    flex: 1,
    padding: Spacing.cardPadding,
  },
  bodyPressed: {
    opacity: 0.7,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  },

  // ─── Quick-Touch Icon ─────────────────────────
  touchBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  touchBtnPressed: {
    opacity: 0.5,
  },
  touchBtnDisabled: {
    opacity: 0.3,
  },
});
