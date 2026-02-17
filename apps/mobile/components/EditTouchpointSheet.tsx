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
  Alert,
} from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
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
  onDelete?: (touchpointId: string) => void;
  isSaving?: boolean;
  isDeleting?: boolean;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  mva: "Quick touch",
  agent: "Agent",
  fitbit: "Fitbit",
  objective: "Objective",
};

const webInputStyle: any = {
  width: "100%",
  minHeight: 42,
  borderWidth: 0,
  paddingTop: 10,
  paddingRight: 12,
  paddingBottom: 10,
  paddingLeft: 12,
  fontSize: 16,
  color: Colors.light.text,
  backgroundColor: "transparent",
  boxSizing: "border-box",
  outlineStyle: "none",
};

export function EditTouchpointSheet({
  touchpoint,
  visible,
  onClose,
  onSave,
  onDelete,
  isSaving,
  isDeleting,
}: EditTouchpointSheetProps) {
  const [note, setNote] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("");
  const [showIosDatePicker, setShowIosDatePicker] = useState(false);
  const [showIosTimePicker, setShowIosTimePicker] = useState(false);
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
      setShowIosDatePicker(false);
      setShowIosTimePicker(false);
    }
  }, [touchpoint]);

  const currentDateTime = getDateFromParts(dateStr, timeStr) ?? new Date();

  const applyDate = (value: Date) => {
    setDateStr(formatDate(value));
    if (validationError) setValidationError(null);
  };

  const applyTime = (value: Date) => {
    setTimeStr(formatTime(value));
    if (validationError) setValidationError(null);
  };

  const openNativeDatePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        mode: "date",
        value: currentDateTime,
        onChange: (event, selectedDate) => {
          if (event.type === "set" && selectedDate) {
            applyDate(selectedDate);
          }
        },
      });
      return;
    }
    setShowIosDatePicker((prev) => !prev);
  };

  const openNativeTimePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        mode: "time",
        value: currentDateTime,
        is24Hour: true,
        onChange: (event, selectedDate) => {
          if (event.type === "set" && selectedDate) {
            applyTime(selectedDate);
          }
        },
      });
      return;
    }
    setShowIosTimePicker((prev) => !prev);
  };

  const handleRemove = () => {
    if (!touchpoint || !onDelete) return;
    Alert.alert(
      "Remove touchpoint?",
      "This will remove this entry from the timeline. You can't undo this.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            onDelete(touchpoint.id);
            onClose();
          },
        },
      ]
    );
  };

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
            {Platform.OS === "web" ? (
              <View style={styles.webInputWrapper}>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(event) => {
                    setDateStr(event.currentTarget.value);
                    if (validationError) setValidationError(null);
                  }}
                  disabled={Boolean(isSaving)}
                  style={webInputStyle}
                />
              </View>
            ) : (
              <>
                <Pressable
                  style={styles.pickerTrigger}
                  onPress={openNativeDatePicker}
                  disabled={isSaving}
                >
                  <Text style={styles.pickerTriggerText}>{dateStr}</Text>
                  <FontAwesome
                    name="calendar"
                    size={14}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>
                {Platform.OS === "ios" && showIosDatePicker ? (
                  <View style={styles.iosPickerContainer}>
                    <DateTimePicker
                      mode="date"
                      value={currentDateTime}
                      display="spinner"
                      onChange={(_event, selectedDate) => {
                        if (selectedDate) {
                          applyDate(selectedDate);
                        }
                      }}
                    />
                  </View>
                ) : null}
              </>
            )}
          </View>

          {/* Time input */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Time</Text>
            {Platform.OS === "web" ? (
              <View style={styles.webInputWrapper}>
                <input
                  type="time"
                  value={timeStr}
                  onChange={(event) => {
                    setTimeStr(event.currentTarget.value);
                    if (validationError) setValidationError(null);
                  }}
                  disabled={Boolean(isSaving)}
                  style={webInputStyle}
                />
              </View>
            ) : (
              <>
                <Pressable
                  style={styles.pickerTrigger}
                  onPress={openNativeTimePicker}
                  disabled={isSaving}
                >
                  <Text style={styles.pickerTriggerText}>{timeStr}</Text>
                  <FontAwesome
                    name="clock-o"
                    size={14}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>
                {Platform.OS === "ios" && showIosTimePicker ? (
                  <View style={styles.iosPickerContainer}>
                    <DateTimePicker
                      mode="time"
                      value={currentDateTime}
                      display="spinner"
                      is24Hour
                      onChange={(_event, selectedDate) => {
                        if (selectedDate) {
                          applyTime(selectedDate);
                        }
                      }}
                    />
                  </View>
                ) : null}
              </>
            )}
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

          <Pressable style={styles.cancelBtn} onPress={onClose} disabled={isSaving || isDeleting}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>

          {onDelete ? (
            <Pressable
              style={[styles.removeBtn, (isSaving || isDeleting) && styles.removeBtnDisabled]}
              onPress={handleRemove}
              disabled={isSaving || isDeleting}
            >
              <Text style={styles.removeBtnText}>
                {isDeleting ? "Removing…" : "Remove from timeline"}
              </Text>
            </Pressable>
          ) : null}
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

function getDateFromParts(dateStr: string, timeStr: string): Date | undefined {
  const timestamp = buildTimestamp(dateStr, timeStr);
  if (!timestamp) return undefined;
  const date = new Date(timestamp);
  return isNaN(date.getTime()) ? undefined : date;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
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
  pickerTrigger: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.light.background,
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerTriggerText: {
    ...Typography.body,
    color: Colors.light.text,
  },
  iosPickerContainer: {
    marginTop: Spacing.sm,
    borderRadius: Spacing.sm,
    overflow: "hidden",
    backgroundColor: Colors.light.background,
  },
  webInputWrapper: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    backgroundColor: Colors.light.background,
    overflow: "hidden",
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
  removeBtn: {
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  removeBtnDisabled: {
    opacity: 0.5,
  },
  removeBtnText: {
    ...Typography.caption,
    color: Colors.light.warning,
    fontWeight: "500",
  },
});
