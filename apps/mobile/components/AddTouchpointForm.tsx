/**
 * AddTouchpointForm — quick-add touchpoint with optional note.
 *
 * Creates a manual touchpoint timestamped to now.
 * The note field is optional and can be left empty for a quick "I touched this" log.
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
  const [expanded, setExpanded] = useState(false);

  const handleQuickTouch = () => {
    onAdd(undefined);
  };

  const handleAddWithNote = () => {
    const trimmed = note.trim();
    onAdd(trimmed || undefined);
    setNote("");
    setExpanded(false);
  };

  return (
    <View style={styles.container} dataSet={{ component: "AddTouchpointForm" }}>
      <View style={styles.buttonRow}>
        <Pressable
          style={[styles.quickBtn, disabled && styles.btnDisabled]}
          onPress={handleQuickTouch}
          disabled={disabled}
        >
          <Text style={styles.quickBtnText}>Quick Touch</Text>
        </Pressable>
        <Pressable
          style={[styles.noteToggle, disabled && styles.btnDisabled]}
          onPress={() => setExpanded((prev) => !prev)}
          disabled={disabled}
        >
          <Text style={styles.noteToggleText}>
            {expanded ? "Cancel" : "+ Note"}
          </Text>
        </Pressable>
      </View>

      {expanded ? (
        <View style={styles.noteRow}>
          <TextInput
            style={styles.noteInput}
            placeholder="What did you do?"
            placeholderTextColor={Colors.light.textMuted}
            value={note}
            onChangeText={setNote}
            onSubmitEditing={handleAddWithNote}
            returnKeyType="done"
            multiline
            numberOfLines={2}
            editable={!disabled}
          />
          <Pressable
            style={[styles.addBtn, disabled && styles.btnDisabled]}
            onPress={handleAddWithNote}
            disabled={disabled}
          >
            <Text style={styles.addBtnText}>Log</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickBtn: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  quickBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  noteToggle: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.light.surface,
  },
  noteToggleText: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 10,
  },
  noteInput: {
    flex: 1,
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
  },
  addBtn: {
    marginLeft: 8,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: "flex-end",
  },
  addBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
});
