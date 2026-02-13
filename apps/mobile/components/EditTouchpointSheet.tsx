/**
 * EditTouchpointSheet — bottom sheet for editing a touchpoint's note and timestamp.
 *
 * Opened via long-press on a touchpoint timeline entry.
 * Only `note` and `timestamp` are editable — `source` is display-only.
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
import type { Touchpoint } from "@/lib/api/types";

interface EditTouchpointSheetProps {
  touchpoint: Touchpoint | null;
  visible: boolean;
  onClose: () => void;
  onSave: (body: { timestamp?: string; note?: string }) => void;
  isSaving?: boolean;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  mva: "MVA",
  agent: "Agent",
  fitbit: "Fitbit",
};

export function EditTouchpointSheet({
  touchpoint,
  visible,
  onClose,
  onSave,
  isSaving,
}: EditTouchpointSheetProps) {
  const [note, setNote] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sync state when touchpoint changes
  useEffect(() => {
    if (touchpoint) {
      setNote(touchpoint.note ?? "");
      setValidationError(null);

      const d = new Date(touchpoint.timestamp);
      // Format as YYYY-MM-DD for the date input
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      setDateStr(`${year}-${month}-${day}`);

      // Format as HH:MM for the time input
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      setTimeStr(`${hours}:${minutes}`);
    }
  }, [touchpoint]);

  const handleSave = () => {
    if (!touchpoint) return;

    const updates: { timestamp?: string; note?: string } = {};

    // Build timestamp from date + time
    const newTimestamp = buildTimestamp(dateStr, timeStr);
    if (!newTimestamp) {
      setValidationError("Use format YYYY-MM-DD and HH:MM");
      return;
    }
    if (newTimestamp && newTimestamp !== touchpoint.timestamp) {
      updates.timestamp = newTimestamp;
    }

    // Note change
    const trimmedNote = note.trim();
    const originalNote = touchpoint.note ?? "";
    if (trimmedNote !== originalNote) {
      updates.note = trimmedNote || undefined;
    }

    if (Object.keys(updates).length > 0) {
      onSave(updates);
    } else {
      onClose();
    }
  };

  if (!touchpoint) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay} dataSet={{ component: "EditTouchpointSheet" }}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>Edit Touchpoint</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <FontAwesome
                name="times"
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          </View>

          {/* Source (read-only) */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Source</Text>
            <Text style={styles.fieldReadOnly}>
              {SOURCE_LABELS[touchpoint.source] ?? touchpoint.source}
            </Text>
          </View>

          {/* Date input */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Date</Text>
            <TextInput
              style={styles.input}
              value={dateStr}
              onChangeText={(v) => {
                setDateStr(v);
                if (validationError) setValidationError(null);
              }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.light.textMuted}
              keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
              maxLength={10}
              editable={!isSaving}
              {...(Platform.OS === "web"
                ? ({
                    // react-native-web supports passing `type` through to <input>
                    type: "date",
                    inputMode: "numeric",
                  } as Record<string, unknown>)
                : {})}
            />
          </View>

          {/* Time input */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Time</Text>
            <TextInput
              style={styles.input}
              value={timeStr}
              onChangeText={(v) => {
                setTimeStr(v);
                if (validationError) setValidationError(null);
              }}
              placeholder="HH:MM"
              placeholderTextColor={Colors.light.textMuted}
              keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
              maxLength={5}
              editable={!isSaving}
              {...(Platform.OS === "web"
                ? ({
                    // react-native-web supports passing `type` through to <input>
                    type: "time",
                    inputMode: "numeric",
                  } as Record<string, unknown>)
                : {})}
            />
            {validationError ? (
              <Text style={styles.validationError}>{validationError}</Text>
            ) : null}
          </View>

          {/* Note input */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Note</Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              value={note}
              onChangeText={setNote}
              placeholder="Add a note…"
              placeholderTextColor={Colors.light.textMuted}
              multiline
              numberOfLines={3}
              editable={!isSaving}
            />
          </View>

          {/* Save button */}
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

/**
 * Build an ISO timestamp from separate date (YYYY-MM-DD) and time (HH:MM) strings.
 * Returns undefined if the format is invalid.
 */
function buildTimestamp(dateStr: string, timeStr: string): string | undefined {
  const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = timeStr.match(/^(\d{2}):(\d{2})$/);

  if (!dateMatch || !timeMatch) return undefined;

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  const day = parseInt(dateMatch[3], 10);
  const hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);

  if (month < 1 || month > 12) return undefined;
  if (hours < 0 || hours > 23) return undefined;
  if (minutes < 0 || minutes > 59) return undefined;

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > daysInMonth) return undefined;

  const d = new Date(year, month - 1, day, hours, minutes);

  if (isNaN(d.getTime())) return undefined;

  // Ensure the Date constructor didn't overflow inputs (strict parse).
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day ||
    d.getHours() !== hours ||
    d.getMinutes() !== minutes
  ) {
    return undefined;
  }
  return d.toISOString();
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
    maxHeight: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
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
  fieldReadOnly: {
    ...Typography.body,
    color: Colors.light.textMuted,
    paddingVertical: Spacing.xs,
  },
  validationError: {
    ...Typography.caption,
    color: Colors.light.warning,
    marginTop: Spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  noteInput: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  saveBtn: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    alignItems: "center",
    marginTop: Spacing.sm,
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
