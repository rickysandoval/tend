/**
 * ObjectiveList — renders objectives grouped by status with an add form.
 *
 * Sections:
 *  1. Open objectives (primary)
 *  2. Completed objectives (collapsed by default)
 *  3. Add objective form (always visible)
 *
 * Archived objectives are shown only if present, below completed.
 */

import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import type { ObjectiveStatus } from "@/lib/api/types";
import type { ObjectivesByStatus } from "@/hooks/use-activity-detail";
import { ObjectiveItem } from "./ObjectiveItem";
import Colors from "@/constants/Colors";

interface ObjectiveListProps {
  objectives: ObjectivesByStatus;
  onTransition: (id: string, toStatus: ObjectiveStatus) => void;
  onAdd: (label: string) => void;
  isMutating?: boolean;
}

export function ObjectiveList({
  objectives,
  onTransition,
  onAdd,
  isMutating,
}: ObjectiveListProps) {
  const [newLabel, setNewLabel] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);

  const handleAdd = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewLabel("");
  };

  return (
    <View>
      {/* Open objectives */}
      {objectives.open.length > 0 ? (
        objectives.open.map((obj) => (
          <ObjectiveItem
            key={obj.id}
            objective={obj}
            onTransition={onTransition}
            disabled={isMutating}
          />
        ))
      ) : (
        <Text style={styles.emptyHint}>No open objectives</Text>
      )}

      {/* Add form */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          placeholder="Add an objective…"
          placeholderTextColor={Colors.light.textMuted}
          value={newLabel}
          onChangeText={setNewLabel}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          editable={!isMutating}
        />
        <Pressable
          style={[styles.addBtn, !newLabel.trim() && styles.addBtnDisabled]}
          onPress={handleAdd}
          disabled={!newLabel.trim() || isMutating}
        >
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>

      {/* Completed section (collapsible) */}
      {objectives.completed.length > 0 ? (
        <View style={styles.completedSection}>
          <Pressable
            style={styles.toggleRow}
            onPress={() => setShowCompleted((prev) => !prev)}
          >
            <Text style={styles.toggleText}>
              {showCompleted ? "▾" : "▸"} Completed ({objectives.completed.length})
            </Text>
          </Pressable>
          {showCompleted
            ? objectives.completed.map((obj) => (
                <ObjectiveItem
                  key={obj.id}
                  objective={obj}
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
            <ObjectiveItem
              key={obj.id}
              objective={obj}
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
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: "center",
    paddingVertical: 8,
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 4,
  },
  addInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  addBtn: {
    marginLeft: 8,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnDisabled: {
    opacity: 0.4,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  completedSection: {
    marginTop: 12,
  },
  toggleRow: {
    paddingVertical: 6,
  },
  toggleText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  archivedSection: {
    marginTop: 8,
  },
  subsectionLabel: {
    fontSize: 14,
    color: Colors.light.textMuted,
    fontWeight: "500",
    marginBottom: 6,
  },
});
