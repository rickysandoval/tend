/**
 * ObjectiveItem — renders a single objective with status transition actions.
 *
 * Actions available per status:
 *  - open:      → complete, → archive
 *  - completed: → reopen,   → archive
 *  - archived:  → reopen
 */

import { View, Text, StyleSheet, Pressable } from "react-native";
import type { Objective, ObjectiveStatus } from "@/lib/api/types";
import Colors from "@/constants/Colors";

interface ObjectiveItemProps {
  objective: Objective;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  disabled?: boolean;
}

export function ObjectiveItem({ objective, onTransition, disabled }: ObjectiveItemProps) {
  const isCompleted = objective.status === "completed";
  const isArchived = objective.status === "archived";

  return (
    <View style={[styles.container, isArchived && styles.containerArchived]}>
      <View style={styles.labelRow}>
        {/* Status indicator */}
        <Pressable
          style={[
            styles.checkbox,
            isCompleted && styles.checkboxCompleted,
            isArchived && styles.checkboxArchived,
          ]}
          onPress={() => {
            if (disabled) return;
            if (objective.status === "open") {
              onTransition(objective.id, "completed");
            } else if (objective.status === "completed") {
              onTransition(objective.id, "open");
            } else {
              onTransition(objective.id, "open");
            }
          }}
          disabled={disabled}
        >
          {isCompleted ? <Text style={styles.checkmark}>✓</Text> : null}
          {isArchived ? <Text style={styles.checkmark}>–</Text> : null}
        </Pressable>

        <Text
          style={[
            styles.label,
            isCompleted && styles.labelCompleted,
            isArchived && styles.labelArchived,
          ]}
          numberOfLines={2}
        >
          {objective.label}
        </Text>
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        {objective.status === "open" ? (
          <Pressable
            style={styles.actionBtn}
            onPress={() => onTransition(objective.id, "archived")}
            disabled={disabled}
          >
            <Text style={styles.actionText}>Archive</Text>
          </Pressable>
        ) : null}
        {objective.status === "completed" ? (
          <Pressable
            style={styles.actionBtn}
            onPress={() => onTransition(objective.id, "archived")}
            disabled={disabled}
          >
            <Text style={styles.actionText}>Archive</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.light.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 8,
  },
  containerArchived: {
    opacity: 0.6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.light.textMuted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  checkboxCompleted: {
    borderColor: Colors.light.success,
    backgroundColor: Colors.light.success,
  },
  checkboxArchived: {
    borderColor: Colors.light.textMuted,
    backgroundColor: Colors.light.textMuted,
  },
  checkmark: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 16,
  },
  label: {
    fontSize: 15,
    color: Colors.light.text,
    flex: 1,
  },
  labelCompleted: {
    textDecorationLine: "line-through",
    color: Colors.light.textSecondary,
  },
  labelArchived: {
    textDecorationLine: "line-through",
    color: Colors.light.textMuted,
  },
  actions: {
    flexDirection: "row",
    marginLeft: 8,
  },
  actionBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  actionText: {
    fontSize: 13,
    color: Colors.light.textMuted,
  },
});
