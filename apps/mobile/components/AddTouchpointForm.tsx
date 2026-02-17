/**
 * AddTouchpointForm — log a touchpoint with optional note.
 *
 * Text input is visible by default so logging a note is the primary flow.
 * "Quick touch" (no note) is a secondary, clearly labeled action.
 */

import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import Colors from "@/constants/Colors";

interface AddTouchpointFormProps {
  onAdd: (note: string | undefined) => void;
  disabled?: boolean;
}

export function AddTouchpointForm({ onAdd, disabled }: AddTouchpointFormProps) {
  const [note, setNote] = useState("");

  const hasNote = note.trim().length > 0;
  const quickTouchDisabled = disabled || hasNote;

  const handleLog = () => {
    const trimmed = note.trim();
    onAdd(trimmed || undefined);
    setNote("");
  };

  const handleQuickTouch = () => {
    onAdd(undefined);
  };

  return (
    <View style={styles.container} dataSet={{ component: "AddTouchpointForm" }}>
      <TextInput
        style={styles.noteInput}
        placeholder="What did you do? (optional)"
        placeholderTextColor={Colors.light.textMuted}
        value={note}
        onChangeText={setNote}
        onSubmitEditing={handleLog}
        returnKeyType="done"
        multiline
        numberOfLines={2}
        editable={!disabled}
      />
      <View style={styles.buttonRow}>
        <Pressable
          style={[styles.quickTouchBtn, quickTouchDisabled && styles.btnDisabled]}
          onPress={handleQuickTouch}
          disabled={quickTouchDisabled}
          accessibilityLabel="Quick touch — log without a note"
        >
          <Text style={styles.quickTouchBtnText}>Quick touch</Text>
        </Pressable>
        <Pressable
          style={[styles.logBtn, disabled && styles.btnDisabled]}
          onPress={handleLog}
          disabled={disabled}
        >
          <Text style={styles.logBtnText}>Log</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    minHeight: 44,
    textAlignVertical: "top",
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
  },
  quickTouchBtn: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.light.surface,
  },
  quickTouchBtnText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  logBtn: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  logBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  btnDisabled: {
    opacity: 0.4,
  },
});
