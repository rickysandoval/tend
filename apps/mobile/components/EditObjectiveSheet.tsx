/**
 * EditObjectiveSheet — bottom sheet for editing an objective's label.
 *
 * Same UX pattern as EditTouchpointSheet: text field for the label, Save/Cancel.
 * Opened via long-press → Edit on an objective.
 */

import { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { Objective } from "@/lib/api/types";
import { BottomSheet } from "@/components/BottomSheet";
import { SheetActionsRow } from "@/components/SheetActionsRow";

interface EditObjectiveSheetProps {
  objective: Objective | null;
  visible: boolean;
  onClose: () => void;
  onSave: (label: string) => void;
  isSaving?: boolean;
}

export function EditObjectiveSheet({
  objective,
  visible,
  onClose,
  onSave,
  isSaving,
}: EditObjectiveSheetProps) {
  const [label, setLabel] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (objective) {
      setLabel(objective.label);
      setValidationError(null);
    }
  }, [objective]);

  const handleSave = () => {
    const trimmed = label.trim();
    if (!trimmed) {
      setValidationError("Add a few words first");
      return;
    }
    if (objective && trimmed !== objective.label) {
      onSave(trimmed);
    } else {
      onClose();
    }
  };

  if (!objective) return null;

  const actions = (
    <>
      <Pressable style={styles.cancelBtn} onPress={onClose} disabled={isSaving}>
        <Text style={styles.cancelBtnText}>Cancel</Text>
      </Pressable>
      <Pressable
        style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        <Text style={styles.saveBtnText}>
          {isSaving ? "Saving…" : "Save Changes"}
        </Text>
      </Pressable>
    </>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Edit Objective">
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Label</Text>
        <TextInput
          style={styles.input}
          value={label}
          onChangeText={(v) => {
            setLabel(v);
            if (validationError) setValidationError(null);
          }}
          placeholder="Objective label…"
          placeholderTextColor={Colors.light.textMuted}
          editable={!isSaving}
          autoFocus
        />
        {validationError ? (
          <Text style={styles.validationError}>{validationError}</Text>
        ) : null}
      </View>
      <SheetActionsRow>{actions}</SheetActionsRow>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: Spacing.lg,
  },
  fieldLabel: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  validationError: {
    ...Typography.caption,
    color: Colors.light.warning,
    marginTop: Spacing.xs,
  },
  saveBtn: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    color: "#fff",
    ...Typography.bodyEmphasis,
  },
  cancelBtn: {
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: Spacing.xs,
  },
  cancelBtnText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
});
