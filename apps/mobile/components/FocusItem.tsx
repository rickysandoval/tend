/**
 * FocusItem — renders a single objective as a soft card.
 *
 * Objectives UX Refinement (PRD):
 *   - No Archive button, no hint text
 *   - Tap toggles open ↔ completed (green accent, grey bg, strikethrough when completed)
 *   - Long-press: Edit | Archive | Delete
 *   - Web: hover-revealed affordance for the same actions
 */

import { useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform, type ViewProps } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Objective, ObjectiveStatus } from "@/lib/api/types";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { ObjectiveActionSheet } from "./ObjectiveActionSheet";

interface FocusItemProps {
  focus: Objective;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  onEdit: (objective: Objective) => void;
  onArchive: (objective: Objective) => void;
  onDelete: (objective: Objective) => void;
  /** When provided, objective sheet shows inline label edit (thread-detail-style); no separate Edit flow */
  onUpdateLabel?: (objectiveId: string, newLabel: string) => void;
  disabled?: boolean;
}

export function FocusItem({
  focus,
  onTransition,
  onEdit,
  onArchive,
  onDelete,
  onUpdateLabel,
  disabled,
}: FocusItemProps) {
  const isOpen = focus.status === "open";
  const isCompleted = focus.status === "completed";

  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const canWebEdit = Platform.OS === "web";
  const [rowHovered, setRowHovered] = useState(false);
  const [editHovered, setEditHovered] = useState(false);
  const hoverOutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showEditAffordance = canWebEdit && (rowHovered || editHovered);

  const handleTap = () => {
    if (disabled) return;
    if (isOpen) {
      onTransition(focus.id, "completed");
    } else {
      onTransition(focus.id, "open");
    }
  };

  const openActionMenu = () => {
    if (disabled) return;
    setActionSheetVisible(true);
  };

  /** Web-only hover props; not in RN View types but supported by react-native-web */
  const webHoverProps: Partial<ViewProps & { onHoverIn?: () => void; onHoverOut?: () => void }> =
    canWebEdit
      ? {
          onHoverIn: () => {
            if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
            setRowHovered(true);
          },
          onHoverOut: () => {
            if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
            hoverOutTimer.current = setTimeout(() => setRowHovered(false), 50);
          },
        }
      : {};

  return (
    <>
      <View
        style={[styles.card, isCompleted && styles.cardCompleted]}
        dataSet={{ component: "FocusItem", objective: focus.label }}
        {...webHoverProps}
      >
        <Pressable
          style={({ pressed }) => [
            styles.contentRow,
            pressed && styles.cardPressed,
          ]}
          onPress={handleTap}
          onLongPress={openActionMenu}
          delayLongPress={400}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={
            isOpen
              ? `Complete objective: ${focus.label}`
              : `Reopen objective: ${focus.label}`
          }
          accessibilityHint="Long press for more options"
        >
          <View
            style={[
              styles.accent,
              isCompleted && styles.accentCompleted,
            ]}
          />
          <View style={styles.textArea}>
            <Text
              style={[
                styles.label,
                isCompleted && styles.labelCompleted,
              ]}
              numberOfLines={2}
            >
              {focus.label}
            </Text>
          </View>
        </Pressable>

        {canWebEdit ? (
          <Pressable
            style={[styles.webEditButton, { opacity: showEditAffordance ? 1 : 0 }]}
            onPress={(e) => {
              e.stopPropagation();
              openActionMenu();
            }}
            onHoverIn={() => {
              if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
              setEditHovered(true);
            }}
            onHoverOut={() => setEditHovered(false)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="More options"
          >
            <FontAwesome
              name="ellipsis-h"
              size={14}
              color={Colors.light.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <ObjectiveActionSheet
        objective={focus}
        visible={actionSheetVisible}
        onClose={() => setActionSheetVisible(false)}
        onEdit={() => {
          setActionSheetVisible(false);
          onEdit(focus);
        }}
        onArchive={() => {
          setActionSheetVisible(false);
          onArchive(focus);
        }}
        onDelete={() => {
          setActionSheetVisible(false);
          onDelete(focus);
        }}
        onUpdateLabel={onUpdateLabel ? (newLabel) => onUpdateLabel(focus.id, newLabel) : undefined}
      />
    </>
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
  textArea: {
    flex: 1,
  },
  label: {
    ...Typography.body,
    color: Colors.light.text,
  },
  labelCompleted: {
    color: Colors.light.textSecondary,
    textDecorationLine: "line-through",
  },
  webEditButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.sm,
  },
});
