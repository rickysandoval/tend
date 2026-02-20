/**
 * ArchivedObjectivesSheet — bottom sheet listing archived objectives.
 *
 * - Tap an objective to reopen (transition to open)
 * - Long-press shows Edit | Delete (no Archive)
 * - Web: hover-revealed affordance for actions
 */

import { useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { Objective } from "@/lib/api/types";
import { ObjectiveActionSheet } from "./ObjectiveActionSheet";

interface ArchivedObjectivesSheetProps {
  objectives: Objective[];
  visible: boolean;
  onClose: () => void;
  onReopen: (id: string) => void;
  onEdit: (objective: Objective) => void;
  onDelete: (objective: Objective) => void;
  /** When provided, action sheet shows inline label edit (thread-detail-style). */
  onUpdateLabel?: (objectiveId: string, newLabel: string) => void;
}

function ArchivedEntry({
  objective,
  onActionMenu,
}: {
  objective: Objective;
  onActionMenu: (obj: Objective) => void;
}) {
  const canWebEdit = Platform.OS === "web";
  const [rowHovered, setRowHovered] = useState(false);
  const [editHovered, setEditHovered] = useState(false);
  const hoverOutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showEdit = canWebEdit && (rowHovered || editHovered);

  return (
    <Pressable
      style={[styles.entry, showEdit && styles.entryHovered]}
      onLongPress={() => onActionMenu(objective)}
      delayLongPress={400}
      onHoverIn={
        canWebEdit
          ? () => {
              if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
              setRowHovered(true);
            }
          : undefined
      }
      onHoverOut={
        canWebEdit
          ? () => {
              if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
              hoverOutTimer.current = setTimeout(() => setRowHovered(false), 50);
            }
          : undefined
      }
    >
      <Text style={styles.entryLabel} numberOfLines={2}>
        {objective.label}
      </Text>
      {canWebEdit ? (
        <Pressable
          style={[styles.webEditButton, { opacity: showEdit ? 1 : 0 }]}
          onPress={(e) => {
            e.stopPropagation();
            onActionMenu(objective);
          }}
          onHoverIn={() => {
            if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
            setEditHovered(true);
          }}
          onHoverOut={() => setEditHovered(false)}
          hitSlop={8}
        >
          <FontAwesome
            name="ellipsis-h"
            size={14}
            color={Colors.light.textSecondary}
          />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export function ArchivedObjectivesSheet({
  objectives,
  visible,
  onClose,
  onReopen,
  onEdit,
  onDelete,
  onUpdateLabel,
}: ArchivedObjectivesSheetProps) {
  const [actionObjective, setActionObjective] = useState<Objective | null>(null);

  const openActionMenu = (obj: Objective) => setActionObjective(obj);
  const closeActionMenu = () => setActionObjective(null);

  const handleReopen = (obj: Objective) => {
    onReopen(obj.id);
    closeActionMenu();
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={onClose} />
          <View style={styles.sheet}>
            <View style={styles.headerRow}>
              <Text style={styles.title}>Archived Objectives</Text>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <FontAwesome
                  name="times"
                  size={18}
                  color={Colors.light.textSecondary}
                />
              </Pressable>
            </View>
            {objectives.length === 0 ? (
              <Text style={styles.empty}>No archived objectives</Text>
            ) : (
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
              >
                {objectives.map((obj) => (
                  <ArchivedEntry
                    key={obj.id}
                    objective={obj}
                    onActionMenu={openActionMenu}
                  />
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <ObjectiveActionSheet
        objective={actionObjective}
        visible={actionObjective !== null}
        onClose={closeActionMenu}
        onEdit={() => {
          if (actionObjective) {
            onEdit(actionObjective);
            closeActionMenu();
          }
        }}
        onReopen={() => {
          if (actionObjective) {
            handleReopen(actionObjective);
          }
        }}
        onDelete={() => {
          if (actionObjective) {
            onDelete(actionObjective);
            closeActionMenu();
          }
        }}
        onUpdateLabel={
          actionObjective && onUpdateLabel
            ? (newLabel) => onUpdateLabel(actionObjective.id, newLabel)
            : undefined
        }
        hideArchive
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    padding: Spacing.lg,
    maxHeight: "70%",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  empty: {
    ...Typography.body,
    color: Colors.light.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  scroll: {
    maxHeight: 300,
  },
  scrollContent: {
    paddingBottom: Spacing.lg,
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.surfaceRaised,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.light.borderLight,
  },
  entryHovered: {},
  entryLabel: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    flex: 1,
  },
  webEditButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.sm,
  },
});
