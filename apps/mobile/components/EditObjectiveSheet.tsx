/**
 * EditObjectiveSheet — bottom sheet for editing an objective's label.
 *
 * Same UX pattern as EditTouchpointSheet: text field for the label, Save/Cancel.
 * Opened via long-press → Edit on an objective.
 */

import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  Platform,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { Objective } from "@/lib/api/types";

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay} dataSet={{ component: "EditObjectiveSheet" }}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Edit Objective</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <FontAwesome
                name="times"
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          </View>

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

          <Pressable
            style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            <Text style={styles.saveBtnText}>
              {isSaving ? "Saving…" : "Save Changes"}
            </Text>
          </Pressable>

          <Pressable style={styles.cancelBtn} onPress={onClose} disabled={isSaving}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
    paddingBottom: Platform.OS === "ios" ? 40 : Spacing.xxl,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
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
