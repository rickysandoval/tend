/**
 * FocusList — renders objectives grouped by status with an add form.
 *
 * Softer visual treatment than a todo list:
 *   - Open objectives shown as accent cards (tap to acknowledge)
 *   - Completed objectives in a collapsible section
 *   - "Add an objective" inline form
 *
 * Section header: "Current Objectives" (no count — avoids "3 remaining" energy).
 * Empty state: "No objectives yet — add one when you have a direction in mind"
 *
 * Note: the data model still uses "objective" — this is a UI/copy rename only.
 */

import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import type { ObjectiveStatus } from "@/lib/api/types";
import type { ObjectivesByStatus } from "@/hooks/use-activity-detail";
import { FocusItem } from "./FocusItem";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface FocusListProps {
  objectives: ObjectivesByStatus;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  onAdd: (label: string) => void;
  isMutating?: boolean;
  /** When false, the add-objective input is hidden (e.g. revealed via an "Add" button next to the section title). Default true. */
  showAddForm?: boolean;
}

export function FocusList({
  objectives,
  onTransition,
  onAdd,
  isMutating,
  showAddForm = true,
}: FocusListProps) {
  const [newLabel, setNewLabel] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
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

  return (
    <View dataSet={{ component: "FocusList" }}>
      {/* Open objectives */}
      {objectives.open.length > 0 ? (
        objectives.open.map((obj) => (
          <FocusItem
            key={obj.id}
            focus={obj}
            onTransition={onTransition}
            disabled={isMutating}
          />
        ))
      ) : !hasAnyObjectives ? (
        <Text style={styles.emptyHint}>
          No objectives yet — add one when you have a direction in mind
        </Text>
      ) : (
        <Text style={styles.emptyHint}>All objectives acknowledged</Text>
      )}

      {/* Add form (optional: hidden when showAddForm is false) */}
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
          {addError ? <Text style={styles.addErrorText}>{addError}</Text> : null}
        </>
      ) : null}

      {/* Completed section (collapsible) */}
      {objectives.completed.length > 0 ? (
        <View style={styles.completedSection}>
          <Pressable
            style={styles.toggleRow}
            onPress={() => setShowCompleted((prev) => !prev)}
          >
            <Text style={styles.toggleText}>
              {showCompleted ? "▾" : "▸"} Acknowledged ({objectives.completed.length})
            </Text>
          </Pressable>
          {showCompleted
            ? objectives.completed.map((obj) => (
                <FocusItem
                  key={obj.id}
                  focus={obj}
                  onTransition={onTransition}
                  disabled={isMutating}
                />
              ))
            : null}
        </View>
      ) : null}

      {/* Archived section */}
      {objectives.archived.length > 0 ? (
        <View style={styles.archivedSection}>
          <Text style={styles.subsectionLabel}>
            Archived ({objectives.archived.length})
          </Text>
          {objectives.archived.map((obj) => (
            <FocusItem
              key={obj.id}
              focus={obj}
              onTransition={onTransition}
              disabled={isMutating}
            />
          ))}
        </View>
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
  completedSection: {
    marginTop: Spacing.md,
  },
  toggleRow: {
    paddingVertical: Spacing.sm,
  },
  toggleText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  archivedSection: {
    marginTop: Spacing.sm,
  },
  subsectionLabel: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontWeight: "500",
    marginBottom: Spacing.sm,
  },
});
