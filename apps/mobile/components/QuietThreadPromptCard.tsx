/**
 * QuietThreadPromptCard — subtly distinguished card for gently inactive threads.
 *
 * Looks almost identical to a normal ThreadCard with two gentle differences:
 *   - Soft tinted border instead of the standard gray
 *   - A small quick-touch icon on the right edge
 *
 * Tapping the card navigates to thread detail (same as ThreadCard).
 * Tapping the icon records a quick touch (source: "mva").
 *
 * No prompts, no multi-button layouts, no inline note — just calm presence.
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Activity } from "@/lib/api/types";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { formatLastTouched } from "@/lib/thread-helpers";

interface QuietThreadPromptCardProps {
  thread: Activity;
  onQuickTouch: (threadId: string, note: string | undefined) => void;
  onDismiss: (threadId: string) => void;
  isMutating?: boolean;
}

export function QuietThreadPromptCard({
  thread,
  onQuickTouch,
  onDismiss,
  isMutating,
}: QuietThreadPromptCardProps) {
  const router = useRouter();

  return (
    <View
      style={styles.card}
      dataSet={{ component: "QuietThreadPromptCard", thread: thread.name }}
    >
      <Pressable
        style={({ pressed }) => [
          styles.body,
          pressed && styles.bodyPressed,
        ]}
        onPress={() => router.push(`/thread/${thread.id}`)}
        onLongPress={() => onDismiss(thread.id)}
        delayLongPress={400}
        accessibilityRole="button"
        accessibilityLabel={`View ${thread.name}. Long press to dismiss.`}
      >
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {thread.name}
          </Text>
        </View>
        <Text style={styles.lastTouched}>
          {thread.lastTouchedAt
            ? formatLastTouched(thread.lastTouchedAt)
            : "New"}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.touchBtn,
          pressed && styles.touchBtnPressed,
          isMutating && styles.touchBtnDisabled,
        ]}
        onPress={() => onQuickTouch(thread.id, undefined)}
        disabled={isMutating}
        accessibilityRole="button"
        accessibilityLabel={`Quick touch ${thread.name}`}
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
