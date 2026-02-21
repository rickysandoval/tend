/**
 * ObjectiveActionSheet — contextual menu for an objective.
 *
 * Thread-detail-style: card rows (surfaceRaised, icon + label, semantic color),
 * danger separate. When onUpdateLabel is provided: inline label edit (tap-to-edit,
 * optimistic) + Archive/Reopen; otherwise Edit | Archive | Delete (or Reopen when archived).
 * Opened via long-press on mobile or via hover-revealed affordance on web.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Dimensions } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { Objective } from "@/lib/api/types";
import { BottomSheet } from "@/components/BottomSheet";

interface Action {
  key: string;
  label: string;
  icon: "pencil" | "archive" | "trash-o" | "refresh";
  onPress: () => void;
  color: string;
  isDanger?: boolean;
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
  /**
   * When provided, show inline label edit (tap-to-edit, optimistic) and omit Edit action.
   * Same mental model as thread-detail-style sheet: properties + actions in one place.
   */
  onUpdateLabel?: (newLabel: string) => void;
  /** When provided, show optional target field (free text) with save via PATCH. */
  onUpdateTarget?: (newTarget: string) => void;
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
  onUpdateLabel,
  onUpdateTarget,
}: ObjectiveActionSheetProps) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(objective?.label ?? "");
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetValue, setTargetValue] = useState(objective?.target ?? "");
  const labelInputRef = useRef<TextInput>(null);
  const targetInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (objective) {
      setLabelValue(objective.label);
      setTargetValue(objective.target ?? "");
    }
  }, [objective?.id, objective?.label, objective?.target]);

  if (!objective) return null;

  const hasInlineEdit = onUpdateLabel != null;

  const primaryActions: Action[] = [
    ...(!hasInlineEdit ? [{ key: "edit" as const, label: "Edit", icon: "pencil" as const, onPress: onEdit, color: Colors.light.text }] : []),
    ...(!hideArchive && onArchive
      ? [{ key: "archive" as const, label: "Archive", icon: "archive" as const, onPress: onArchive, color: Colors.light.textMuted }]
      : []),
    ...(hideArchive && onReopen
      ? [{ key: "reopen" as const, label: "Reopen", icon: "refresh" as const, onPress: onReopen, color: Colors.light.tint }]
      : []),
  ];

  const handleAction = (action: Action) => {
    onClose();
    action.onPress();
  };

  const handleStartEditLabel = useCallback(() => {
    setLabelValue(objective.label);
    setEditingLabel(true);
    setTimeout(() => labelInputRef.current?.focus(), 100);
  }, [objective.label]);

  const handleSaveLabel = useCallback(() => {
    const trimmed = labelValue.trim();
    if (trimmed && trimmed !== objective.label && onUpdateLabel) {
      onUpdateLabel(trimmed);
    } else {
      setLabelValue(objective.label);
    }
    setEditingLabel(false);
  }, [labelValue, objective.label, onUpdateLabel]);

  const handleSaveTarget = useCallback(() => {
    const trimmed = targetValue.trim();
    const current = (objective.target ?? "").trim();
    if (trimmed !== current && onUpdateTarget) {
      onUpdateTarget(trimmed);
    } else {
      setTargetValue(objective.target ?? "");
    }
    setEditingTarget(false);
  }, [targetValue, objective.target, onUpdateTarget]);

  /** Backdrop tap: commit in-progress edits then close (§1). */
  const handleClose = useCallback(() => {
    handleSaveLabel();
    handleSaveTarget();
    onClose();
  }, [handleSaveLabel, handleSaveTarget, onClose]);

  const scrollMaxHeight = Dimensions.get("window").height * 0.85;

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
    >
      <ScrollView
        style={[styles.sheetScroll, { maxHeight: scrollMaxHeight }]}
        contentContainerStyle={styles.sheetContent}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={handleSaveLabel} style={styles.tapOutsideTarget}>
          {hasInlineEdit ? (
            <View style={styles.labelField}>
              <Text style={styles.fieldLabel}>Label</Text>
              {editingLabel ? (
                <TextInput
                  ref={labelInputRef}
                  style={styles.textInput}
                  value={labelValue}
                  onChangeText={setLabelValue}
                  onBlur={handleSaveLabel}
                  onSubmitEditing={handleSaveLabel}
                  returnKeyType="done"
                  autoCapitalize="sentences"
                  maxLength={200}
                />
              ) : (
                <Pressable onPress={handleStartEditLabel}>
                  <Text style={styles.fieldValue}>{objective.label}</Text>
                </Pressable>
              )}
            </View>
          ) : null}

          {onUpdateTarget != null ? (
            <View style={styles.labelField}>
              <Text style={styles.fieldLabel}>Target (optional)</Text>
              {editingTarget ? (
                <TextInput
                  ref={targetInputRef}
                  style={styles.textInput}
                  placeholder="e.g. by end of month"
                  placeholderTextColor={Colors.light.textMuted}
                  value={targetValue}
                  onChangeText={setTargetValue}
                  onBlur={handleSaveTarget}
                  onSubmitEditing={handleSaveTarget}
                  returnKeyType="done"
                  maxLength={500}
                />
              ) : (
                <Pressable
                  onPress={() => {
                    setTargetValue(objective.target ?? "");
                    setEditingTarget(true);
                    setTimeout(() => targetInputRef.current?.focus(), 100);
                  }}
                >
                  <Text style={styles.fieldValue} numberOfLines={2}>
                    {(objective.target ?? "").trim() || "Add a target…"}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}

          {primaryActions.length > 0 ? (
            <View style={styles.actionsSection}>
              <Text style={styles.actionsSectionLabel}>Actions</Text>
              {primaryActions.map((action) => (
                <Pressable
                  key={action.key}
                  style={({ pressed }) => [
                    styles.actionCard,
                    pressed && styles.actionCardPressed,
                  ]}
                  onPress={() => handleAction(action)}
                >
                  <FontAwesome
                    name={action.icon}
                    size={16}
                    color={action.color}
                    style={styles.actionIcon}
                  />
                  <Text style={[styles.actionLabel, { color: action.color }]} numberOfLines={2}>
                    {action.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={styles.dangerZone}>
            <Pressable
              style={styles.dangerRow}
              onPress={() => {
                onClose();
                onDelete();
              }}
            >
              <FontAwesome
                name="trash-o"
                size={14}
                color={Colors.light.danger}
                style={styles.dangerIcon}
              />
              <Text style={styles.dangerText}>Delete</Text>
            </Pressable>
          </View>
        </Pressable>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetContent: {
    paddingBottom: Spacing.md,
  },
  tapOutsideTarget: {
    flexGrow: 1,
  },
  actionsSection: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
    marginBottom: Spacing.sm,
  },
  actionsSectionLabel: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.md,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.cardRadius,
    backgroundColor: Colors.light.surfaceRaised,
    marginBottom: Spacing.sm,
  },
  actionCardPressed: {
    opacity: 0.7,
  },
  actionIcon: {
    marginRight: Spacing.md,
    width: 20,
    textAlign: "center",
  },
  actionLabel: {
    ...Typography.caption,
    flex: 1,
  },
  dangerZone: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
  },
  dangerIcon: {
    marginRight: Spacing.sm,
  },
  dangerText: {
    ...Typography.caption,
    color: Colors.light.danger,
  },
  labelField: {
    marginBottom: Spacing.lg,
  },
  fieldLabel: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  fieldValue: {
    ...Typography.body,
    color: Colors.light.text,
    paddingVertical: Spacing.xs,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
});
