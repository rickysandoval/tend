/**
 * FocusItem — renders a single objective as a soft card.
 *
 * Visual treatment is softer than a todo/checkbox list:
 *   - Open: warm card with subtle left accent, tap to acknowledge
 *   - Completed: muted with "Done" acknowledgment badge
 *   - Archived: faded with minimal presence
 *
 * Actions available per status:
 *   - open:      tap card → complete (acknowledge), archive via button
 *   - completed: tap card → reopen, archive via button
 *   - archived:  tap card → reopen
 *
 * Note: the data model still uses "objective" — this is a UI/copy rename only.
 */

import { View, Text, StyleSheet, Pressable } from "react-native";
import type { Objective, ObjectiveStatus } from "@/lib/api/types";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface FocusItemProps {
  focus: Objective;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  disabled?: boolean;
}

export function FocusItem({ focus, onTransition, disabled }: FocusItemProps) {
  const isOpen = focus.status === "open";
  const isCompleted = focus.status === "completed";
  const isArchived = focus.status === "archived";

  const handleTap = () => {
    if (disabled) return;
    if (isOpen) {
      onTransition(focus.id, "completed");
    } else {
      onTransition(focus.id, "open");
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        isCompleted && styles.cardCompleted,
        isArchived && styles.cardArchived,
        pressed && styles.cardPressed,
      ]}
      onPress={handleTap}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={
        isOpen
          ? `Acknowledge objective: ${focus.label}`
          : `Reopen objective: ${focus.label}`
      }
      dataSet={{ component: "FocusItem", objective: focus.label }}
    >
      <View style={styles.contentRow}>
        {/* Status accent */}
        <View
          style={[
            styles.accent,
            isCompleted && styles.accentCompleted,
            isArchived && styles.accentArchived,
          ]}
        />

        <View style={styles.textArea}>
          <Text
            style={[
              styles.label,
              isCompleted && styles.labelCompleted,
              isArchived && styles.labelArchived,
            ]}
            numberOfLines={2}
          >
            {focus.label}
          </Text>

          {/* Status hint */}
          {isCompleted ? (
            <Text style={styles.statusHint}>Done — tap to reopen</Text>
          ) : isArchived ? (
            <Text style={styles.statusHint}>Archived — tap to reopen</Text>
          ) : null}
        </View>
      </View>

      {/* Archive action for open and completed */}
      {(isOpen || isCompleted) && !isArchived ? (
        <Pressable
          style={styles.archiveBtn}
          onPress={() => onTransition(focus.id, "archived")}
          disabled={disabled}
          hitSlop={8}
        >
          <Text style={styles.archiveBtnText}>Archive</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.lg,
    paddingLeft: 0,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.light.borderLight,
  },
  cardCompleted: {
    backgroundColor: Colors.light.surfaceRaised,
    borderColor: Colors.light.borderLight,
  },
  cardArchived: {
    opacity: 0.55,
    backgroundColor: Colors.light.surfaceRaised,
  },
  cardPressed: {
    opacity: 0.7,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  accent: {
    width: 3,
    height: "70%",
    minHeight: 20,
    borderRadius: 2,
    backgroundColor: Colors.light.tint,
    marginLeft: Spacing.md,
    marginRight: Spacing.md,
  },
  accentCompleted: {
    backgroundColor: Colors.light.success,
  },
  accentArchived: {
    backgroundColor: Colors.light.textMuted,
  },
  textArea: {
    flex: 1,
  },
  label: {
    ...Typography.body,
    color: Colors.light.text,
  },
  labelCompleted: {
    color: Colors.light.textSecondary,
  },
  labelArchived: {
    color: Colors.light.textMuted,
  },
  statusHint: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
  archiveBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    marginLeft: Spacing.sm,
  },
  archiveBtnText: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
});
