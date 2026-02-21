/**
 * FocusList — renders objectives in a single list with add form.
 *
 * Objectives UX Refinement (PRD):
 *   - Single section: open first, completed at bottom (no collapsible "Acknowledged")
 *   - "Archive completed" link below list when there are completed objectives
 *   - "Archived (N)" tappable row — opens sheet with archived list (no inline rendering)
 *   - Use "completed" throughout, not "acknowledged"
 *
 * When onReorder is provided, open objectives are rendered in a drag list; reorder is persisted via the callback.
 */

import { useState, useCallback } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import DragList, { type DragListRenderItemInfo } from "react-native-draglist";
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
  /** When provided, objective action sheet shows optional target field. */
  onUpdateTarget?: (objectiveId: string, newTarget: string) => void;
  /** When provided, open objectives are draggable; this is called with the new order to persist. */
  onReorder?: (newOrder: Objective[]) => void;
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
  onUpdateTarget,
  onReorder,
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

  const handleReordered = useCallback(
    async (fromIndex: number, toIndex: number) => {
      if (!onReorder) return;
      const copy = [...objectives.open];
      const [removed] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, removed);
      onReorder(copy);
    },
    [objectives.open, onReorder]
  );

  const hasAnyObjectives =
    objectives.open.length + objectives.completed.length + objectives.archived.length > 0;
  const hasCompleted = objectives.completed.length > 0;
  const hasArchived = objectives.archived.length > 0;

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

      {/* Open objectives (drag-to-reorder when onReorder provided) */}
      {objectives.open.length > 0 && onReorder ? (
        <DragList<Objective>
          data={objectives.open}
          keyExtractor={(obj) => obj.id}
          onReordered={handleReordered}
          renderItem={(info: DragListRenderItemInfo<Objective>) => (
            <FocusItem
              focus={info.item}
              onTransition={onTransition}
              onEdit={onEdit}
              onArchive={onArchive}
              onDelete={onDelete}
              onUpdateLabel={onUpdateLabel}
              onUpdateTarget={onUpdateTarget}
              onDragStart={info.onDragStart}
              onDragEnd={info.onDragEnd}
              isDragging={info.isActive}
              disabled={isMutating}
            />
          )}
        />
      ) : objectives.open.length > 0 ? (
        objectives.open.map((obj) => (
          <FocusItem
            key={obj.id}
            focus={obj}
            onTransition={onTransition}
            onEdit={onEdit}
            onArchive={onArchive}
            onDelete={onDelete}
            onUpdateLabel={onUpdateLabel}
            onUpdateTarget={onUpdateTarget}
            disabled={isMutating}
          />
        ))
      ) : null}

      {/* Completed objectives (no reorder) */}
      {objectives.completed.length > 0
        ? objectives.completed.map((obj) => (
            <FocusItem
              key={obj.id}
              focus={obj}
              onTransition={onTransition}
              onEdit={onEdit}
              onArchive={onArchive}
              onDelete={onDelete}
              onUpdateLabel={onUpdateLabel}
              onUpdateTarget={onUpdateTarget}
              disabled={isMutating}
            />
          ))
        : null}

      {!hasAnyObjectives && !showAddForm ? (
        <Text style={styles.emptyHint}>
          No objectives yet — add one when you have a direction in mind
        </Text>
      ) : null}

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
