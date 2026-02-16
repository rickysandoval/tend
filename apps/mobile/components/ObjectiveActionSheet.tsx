/**
 * ObjectiveActionSheet — contextual menu for an objective.
 *
 * Shows Edit | Archive | Delete (or Edit | Delete when in archived context).
 * Opened via long-press on mobile or via hover-revealed affordance on web.
 */

import {
  View,
  Text,
  Pressable,
  Modal,
  StyleSheet,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { Objective } from "@/lib/api/types";

interface Action {
  key: string;
  label: string;
  icon: "pencil" | "archive" | "trash-o" | "refresh";
  onPress: () => void;
  destructive?: boolean;
}

interface ObjectiveActionSheetProps {
  objective: Objective | null;
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onArchive?: () => void;
  onReopen?: () => void;
  onDelete: () => void;
  /** When true, Archive is hidden and Reopen is shown (archived sheet context) */
  hideArchive?: boolean;
}

export function ObjectiveActionSheet({
  objective,
  visible,
  onClose,
  onEdit,
  onArchive,
  onReopen,
  onDelete,
  hideArchive,
}: ObjectiveActionSheetProps) {
  if (!objective) return null;

  const actions: Action[] = [
    { key: "edit", label: "Edit", icon: "pencil", onPress: onEdit },
    ...(!hideArchive && onArchive
      ? [{ key: "archive", label: "Archive", icon: "archive" as const, onPress: onArchive }]
      : []),
    ...(hideArchive && onReopen
      ? [{ key: "reopen", label: "Reopen", icon: "refresh" as const, onPress: onReopen }]
      : []),
    { key: "delete", label: "Delete", icon: "trash-o", onPress: onDelete, destructive: true },
  ];

  const handleAction = (action: Action) => {
    onClose();
    action.onPress();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          <Text style={styles.title} numberOfLines={1}>
            {objective.label}
          </Text>
          {actions.map((action) => (
            <Pressable
              key={action.key}
              style={({ pressed }) => [
                styles.actionRow,
                pressed && styles.actionRowPressed,
                action.destructive && styles.actionRowDestructive,
              ]}
              onPress={() => handleAction(action)}
            >
              <FontAwesome
                name={action.icon}
                size={16}
                color={action.destructive ? Colors.light.danger : Colors.light.text}
              />
              <Text
                style={[
                  styles.actionLabel,
                  action.destructive && styles.actionLabelDestructive,
                ]}
              >
                {action.label}
              </Text>
            </Pressable>
          ))}
          <Pressable style={styles.cancelRow} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  title: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Spacing.cardRadius,
  },
  actionRowPressed: {
    backgroundColor: Colors.light.surfaceRaised,
  },
  actionRowDestructive: {},
  actionLabel: {
    ...Typography.body,
    color: Colors.light.text,
  },
  actionLabelDestructive: {
    color: Colors.light.danger,
  },
  cancelRow: {
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  cancelText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
});
