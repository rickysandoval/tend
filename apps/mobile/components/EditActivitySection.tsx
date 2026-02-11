/**
 * Edit Activity Section — inline edit surface on the Activity Detail screen.
 *
 * Accessible via a "⋯" menu that expands to show editable fields:
 *  - Name (text input)
 *  - Category (text input, free text)
 *  - Gentle interval (human-readable presets)
 *
 * Changes auto-save on blur/confirm with optimistic update.
 * The edit surface is intentionally secondary — not the hero of the detail screen.
 */

import { useState, useCallback, useRef } from "react";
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
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { useUpdateActivity, useDeleteActivity } from "@/hooks/use-activities";
import type { Activity } from "@/lib/api/types";

// --- Gentle interval presets ---

interface IntervalPreset {
  label: string;
  days: number | undefined;
}

const INTERVAL_PRESETS: IntervalPreset[] = [
  { label: "Every few days", days: 3 },
  { label: "Weekly", days: 7 },
  { label: "Twice a month", days: 14 },
  { label: "Monthly", days: 30 },
  { label: "No nudges", days: undefined },
];

function getIntervalLabel(days: number | undefined): string {
  if (days === undefined || days === null) return "No nudges";
  const preset = INTERVAL_PRESETS.find((p) => p.days === days);
  if (preset) return preset.label;
  // Fallback for non-standard values
  if (days <= 3) return "Every few days";
  if (days <= 7) return "Weekly";
  if (days <= 14) return "Twice a month";
  return "Monthly";
}

// --- Props ---

interface EditActivitySectionProps {
  activity: Activity;
}

export function EditActivitySection({ activity }: EditActivitySectionProps) {
  const router = useRouter();
  const updateActivity = useUpdateActivity();
  const deleteActivityMutation = useDeleteActivity();

  const [expanded, setExpanded] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [editingCategory, setEditingCategory] = useState(false);
  const [nameValue, setNameValue] = useState(activity.name);
  const [categoryValue, setCategoryValue] = useState(activity.category ?? "");
  const [showIntervalPicker, setShowIntervalPicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const nameInputRef = useRef<TextInput>(null);
  const categoryInputRef = useRef<TextInput>(null);

  const handleToggle = useCallback(() => {
    setExpanded((prev) => !prev);
    // Reset sub-states when collapsing
    if (expanded) {
      setEditingName(false);
      setEditingCategory(false);
      setShowIntervalPicker(false);
    }
  }, [expanded]);

  const handleSaveName = useCallback(() => {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== activity.name) {
      updateActivity.mutate({ id: activity.id, body: { name: trimmed } });
    } else {
      setNameValue(activity.name); // Reset if empty
    }
    setEditingName(false);
  }, [nameValue, activity.name, activity.id, updateActivity]);

  const handleSaveCategory = useCallback(() => {
    const trimmed = categoryValue.trim();
    const current = activity.category ?? "";
    if (trimmed !== current) {
      updateActivity.mutate({
        id: activity.id,
        body: { category: trimmed || undefined },
      });
    }
    setEditingCategory(false);
  }, [categoryValue, activity.category, activity.id, updateActivity]);

  const handleSelectInterval = useCallback(
    (days: number | undefined) => {
      if (days !== activity.gentleIntervalDays) {
        updateActivity.mutate({
          id: activity.id,
          body: { gentleIntervalDays: days },
        });
      }
      setShowIntervalPicker(false);
    },
    [activity.gentleIntervalDays, activity.id, updateActivity]
  );

  const handleStartEditName = useCallback(() => {
    setNameValue(activity.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  }, [activity.name]);

  const handleStartEditCategory = useCallback(() => {
    setCategoryValue(activity.category ?? "");
    setEditingCategory(true);
    setTimeout(() => categoryInputRef.current?.focus(), 100);
  }, [activity.category]);

  const handleDeleteConfirm = useCallback(() => {
    deleteActivityMutation.mutate(activity.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        // Navigate back to appropriate tab
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/");
        }
      },
    });
  }, [activity.id, deleteActivityMutation, router]);

  if (!expanded) {
    return (
      <Pressable
        style={styles.toggleButton}
        onPress={handleToggle}
        accessibilityLabel="Edit activity settings"
        accessibilityRole="button"
      >
        <FontAwesome
          name="ellipsis-h"
          size={18}
          color={Colors.light.textSecondary}
        />
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Settings</Text>
        <Pressable onPress={handleToggle} style={styles.closeButton}>
          <FontAwesome
            name="chevron-up"
            size={14}
            color={Colors.light.textSecondary}
          />
        </Pressable>
      </View>

      {/* Name field */}
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Name</Text>
        {editingName ? (
          <View style={styles.inputRow}>
            <TextInput
              ref={nameInputRef}
              style={styles.textInput}
              value={nameValue}
              onChangeText={setNameValue}
              onBlur={handleSaveName}
              onSubmitEditing={handleSaveName}
              returnKeyType="done"
              autoCapitalize="sentences"
              maxLength={100}
            />
          </View>
        ) : (
          <Pressable onPress={handleStartEditName}>
            <Text style={styles.fieldValue}>{activity.name}</Text>
          </Pressable>
        )}
      </View>

      {/* Category field */}
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Category</Text>
        {editingCategory ? (
          <View style={styles.inputRow}>
            <TextInput
              ref={categoryInputRef}
              style={styles.textInput}
              value={categoryValue}
              onChangeText={setCategoryValue}
              onBlur={handleSaveCategory}
              onSubmitEditing={handleSaveCategory}
              placeholder="e.g., Creative, Health, Learning"
              placeholderTextColor={Colors.light.textMuted}
              returnKeyType="done"
              autoCapitalize="sentences"
              maxLength={50}
            />
          </View>
        ) : (
          <Pressable onPress={handleStartEditCategory}>
            <Text
              style={[
                styles.fieldValue,
                !activity.category && styles.fieldPlaceholder,
              ]}
            >
              {activity.category || "Add a category"}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Gentle interval field */}
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Reconnect rhythm</Text>
        {showIntervalPicker ? (
          <View style={styles.presetList}>
            {INTERVAL_PRESETS.map((preset) => {
              const isSelected =
                preset.days === activity.gentleIntervalDays ||
                (preset.days === undefined &&
                  (activity.gentleIntervalDays === undefined ||
                    activity.gentleIntervalDays === null));
              return (
                <Pressable
                  key={preset.label}
                  style={[
                    styles.presetItem,
                    isSelected && styles.presetItemSelected,
                  ]}
                  onPress={() => handleSelectInterval(preset.days)}
                >
                  <Text
                    style={[
                      styles.presetLabel,
                      isSelected && styles.presetLabelSelected,
                    ]}
                  >
                    {preset.label}
                  </Text>
                  {isSelected ? (
                    <FontAwesome
                      name="check"
                      size={14}
                      color={Colors.light.tint}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Pressable onPress={() => setShowIntervalPicker(true)}>
            <Text style={styles.fieldValue}>
              {getIntervalLabel(activity.gentleIntervalDays)}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Save confirmation if mutation pending */}
      {updateActivity.isPending ? (
        <Text style={styles.savingText}>Saving…</Text>
      ) : null}
      {updateActivity.error ? (
        <Text style={styles.errorText}>
          {updateActivity.error.message || "Couldn't save — try again"}
        </Text>
      ) : null}

      {/* Danger zone — delete */}
      <View style={styles.dangerZone}>
        <Pressable
          style={styles.deleteButton}
          onPress={() => setShowDeleteConfirm(true)}
        >
          <FontAwesome
            name="trash-o"
            size={14}
            color={Colors.light.warning}
            style={styles.deleteIcon}
          />
          <Text style={styles.deleteText}>Remove this activity</Text>
        </Pressable>
      </View>

      {/* Delete confirmation modal */}
      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmSheet}>
            <Text style={styles.confirmTitle}>Remove this activity?</Text>
            <Text style={styles.confirmBody}>
              Your touchpoint history and objectives will be gone. This can't be undone.
            </Text>

            {deleteActivityMutation.error ? (
              <Text style={styles.errorText}>
                {deleteActivityMutation.error.message || "Couldn't delete — try again"}
              </Text>
            ) : null}

            <Pressable
              style={[
                styles.confirmDeleteButton,
                deleteActivityMutation.isPending && styles.confirmDeleteButtonDisabled,
              ]}
              onPress={handleDeleteConfirm}
              disabled={deleteActivityMutation.isPending}
            >
              <Text style={styles.confirmDeleteText}>
                {deleteActivityMutation.isPending ? "Removing…" : "Yes, remove it"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.confirmCancelButton}
              onPress={() => setShowDeleteConfirm(false)}
              disabled={deleteActivityMutation.isPending}
            >
              <Text style={styles.confirmCancelText}>Keep it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  toggleButton: {
    alignSelf: "flex-end",
    padding: 8,
    marginTop: -4,
    marginBottom: 4,
  },
  container: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 16,
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.light.text,
  },
  closeButton: {
    padding: 4,
  },
  field: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  fieldValue: {
    fontSize: 15,
    color: Colors.light.text,
    paddingVertical: 4,
  },
  fieldPlaceholder: {
    color: Colors.light.textMuted,
    fontStyle: "italic",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  presetList: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    overflow: "hidden",
  },
  presetItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  presetItemSelected: {
    backgroundColor: `${Colors.light.tint}10`,
  },
  presetLabel: {
    fontSize: 15,
    color: Colors.light.text,
  },
  presetLabelSelected: {
    color: Colors.light.tint,
    fontWeight: "600",
  },
  savingText: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: "center",
  },
  errorText: {
    fontSize: 13,
    color: Colors.light.warning,
    textAlign: "center",
    marginBottom: 8,
  },
  dangerZone: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  deleteIcon: {
    marginRight: 8,
  },
  deleteText: {
    fontSize: 14,
    color: Colors.light.warning,
  },
  confirmOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    padding: 32,
  },
  confirmSheet: {
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.light.text,
    textAlign: "center",
    marginBottom: 8,
  },
  confirmBody: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  confirmDeleteButton: {
    backgroundColor: Colors.light.warning,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  confirmDeleteButtonDisabled: {
    opacity: 0.5,
  },
  confirmDeleteText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  confirmCancelButton: {
    alignItems: "center",
    paddingVertical: 12,
  },
  confirmCancelText: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
});
