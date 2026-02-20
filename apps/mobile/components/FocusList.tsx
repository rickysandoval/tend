/**
 * FocusList — renders objectives in a single list with add form.
 *
 * Objectives UX Refinement (PRD):
 *   - Single section: open first, completed at bottom (no collapsible "Acknowledged")
 *   - "Archive completed" link below list when there are completed objectives
 *   - "Archived (N)" tappable row — opens sheet with archived list (no inline rendering)
 *   - Use "completed" throughout, not "acknowledged"
 */

import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import type { ObjectiveStatus } from "@/lib/api/types";
import type { ObjectivesByStatus } from "@/hooks/use-thread-detail";
import type { Objective } from "@/lib/api/types";
import { FocusItem } from "./FocusItem";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface FocusListProps {
  objectives: ObjectivesByStatus;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  onAdd: (label: string) => void;
  onEdit: (objective: Objective) => void;
  onArchive: (objective: Objective) => void;
  onDelete: (objective: Objective) => void;
  onBatchArchiveCompleted: () => void;
  onOpenArchived: () => void;
  /** When provided, objective action sheet shows inline label edit (thread-detail-style). */
  onUpdateLabel?: (objectiveId: string, newLabel: string) => void;
  isMutating?: boolean;
  /** When false, the add-objective input is hidden. Default true. */
  showAddForm?: boolean;
}

export function FocusList({
  objectives,
  onTransition,
  onAdd,
  onEdit,
  onArchive,
  onDelete,
  onBatchArchiveCompleted,
  onOpenArchived,
  onUpdateLabel,
  isMutating,
  showAddForm = true,
}: FocusListProps) {
  const [newLabel, setNewLabel] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const handleAdd = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setAddError("Add a few words first");
      return;
    }
    onAdd(trimmed);
    setNewLabel("");
    setAddError(null);
  };

  const hasAnyObjectives =
    objectives.open.length + objectives.completed.length + objectives.archived.length > 0;
  const hasCompleted = objectives.completed.length > 0;
  const hasArchived = objectives.archived.length > 0;

  // Combined list: open first, completed at bottom
  const mainListItems = [...objectives.open, ...objectives.completed];

  return (
    <View dataSet={{ component: "FocusList" }}>
      {/* Add form — at top so it appears right under the Add button */}
      {showAddForm ? (
        <>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              placeholder="Add an objective…"
              placeholderTextColor={Colors.light.textMuted}
              value={newLabel}
              onChangeText={(v) => {
                setNewLabel(v);
                if (addError) setAddError(null);
              }}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
              editable={!isMutating}
            />
            <Pressable
              style={[styles.addBtn, !newLabel.trim() && styles.addBtnDisabled]}
              onPress={handleAdd}
              disabled={isMutating}
            >
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
          {addError ? (
            <Text style={styles.addErrorText}>{addError}</Text>
          ) : null}
        </>
      ) : null}

      {/* Single list: open + completed */}
      {mainListItems.length > 0 ? (
        mainListItems.map((obj) => (
          <FocusItem
            key={obj.id}
            focus={obj}
            onTransition={onTransition}
            onEdit={onEdit}
            onArchive={onArchive}
            onDelete={onDelete}
            onUpdateLabel={onUpdateLabel}
            disabled={isMutating}
          />
        ))
      ) : !hasAnyObjectives && !showAddForm ? (
        <Text style={styles.emptyHint}>
          No objectives yet — add one when you have a direction in mind
        </Text>
      ) : (
        null
      )}

      {/* Archive completed batch — subtle link when there are completed objectives */}
      {hasCompleted ? (
        <Pressable
          style={styles.archiveCompletedRow}
          onPress={onBatchArchiveCompleted}
          disabled={isMutating}
        >
          <Text style={styles.archiveCompletedText}>Archive completed</Text>
        </Pressable>
      ) : null}

      {/* Archived (N) — tappable row, opens sheet (archived objectives not rendered inline) */}
      {hasArchived ? (
        <Pressable
          style={styles.archivedRow}
          onPress={onOpenArchived}
          disabled={isMutating}
        >
          <Text style={styles.archivedRowText}>
            Archived ({objectives.archived.length})
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyHint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.md,
    fontStyle: "italic",
  },
  archiveCompletedRow: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  archiveCompletedText: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "500",
  },
  archivedRow: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  archivedRowText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontWeight: "500",
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  addInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.cardRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  addBtn: {
    marginLeft: Spacing.sm,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.cardRadius,
  },
  addBtnDisabled: {
    opacity: 0.4,
  },
  addBtnText: {
    color: "#fff",
    ...Typography.bodyEmphasis,
  },
  addErrorText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: Spacing.xs,
  },
});
