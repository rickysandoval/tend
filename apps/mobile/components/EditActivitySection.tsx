/**
 * EditActivitySheet — the admin bottom sheet for the Activity Detail screen.
 *
 * Opened via the "⋯" header button. Contains:
 *   - Settings: name, category, gentle interval
 *   - Transitions: valid state changes with calm copy
 *   - Danger zone: delete activity
 *
 * Controlled by parent via `visible`/`onClose` props.
 */

import { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  ScrollView,
  StyleSheet,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useUpdateActivity, useDeleteActivity, useTransitionActivity } from "@/hooks/use-activities";
import { useLifeAreas, useCreateLifeArea } from "@/hooks/use-life-areas";
import { resolveLifeAreaColor } from "@/lib/life-areas";
import type { Activity, ActivityState, LifeArea } from "@/lib/api/types";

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
  if (days <= 3) return "Every few days";
  if (days <= 7) return "Weekly";
  if (days <= 14) return "Twice a month";
  return "Monthly";
}

// --- Transition definitions (calm copy from Phase 7) ---

interface TransitionOption {
  toState: ActivityState;
  label: string;
  icon: ComponentProps<typeof FontAwesome>["name"];
  color: string;
}

const TRANSITION_MAP: Record<ActivityState, TransitionOption[]> = {
  active: [
    {
      toState: "completed",
      label: "Mark as complete",
      icon: "check-circle",
      color: Colors.light.success,
    },
    {
      toState: "idea",
      label: "Move to shelf — it'll be here when you're ready",
      icon: "lightbulb-o",
      color: Colors.light.textSecondary,
    },
    {
      toState: "archived",
      label: "Archive — you can always bring it back",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  idea: [
    {
      toState: "active",
      label: "Start working on this",
      icon: "play-circle",
      color: Colors.light.tint,
    },
    {
      toState: "archived",
      label: "Archive",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  completed: [
    {
      toState: "active",
      label: "Pick this back up",
      icon: "refresh",
      color: Colors.light.tint,
    },
    {
      toState: "archived",
      label: "Archive",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  archived: [
    {
      toState: "active",
      label: "Bring this back",
      icon: "undo",
      color: Colors.light.tint,
    },
    {
      toState: "idea",
      label: "Move to ideas",
      icon: "lightbulb-o",
      color: Colors.light.textSecondary,
    },
  ],
};

// --- Props ---

interface EditActivitySheetProps {
  activity: Activity;
  visible: boolean;
  onClose: () => void;
}

export function EditActivitySheet({ activity, visible, onClose }: EditActivitySheetProps) {
  const router = useRouter();
  const updateActivity = useUpdateActivity();
  const deleteActivityMutation = useDeleteActivity();
  const transitionMutation = useTransitionActivity();
  const createLifeArea = useCreateLifeArea();
  const lifeAreaQuery = useLifeAreas();
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];

  const [editingName, setEditingName] = useState(false);
  const [showLifeAreaPicker, setShowLifeAreaPicker] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [showNewAreaInput, setShowNewAreaInput] = useState(false);
  const [nameValue, setNameValue] = useState(activity.name);
  const [showIntervalPicker, setShowIntervalPicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const nameInputRef = useRef<TextInput>(null);
  const newAreaInputRef = useRef<TextInput>(null);

  const transitions = TRANSITION_MAP[activity.state] ?? [];

  const handleClose = useCallback(() => {
    setEditingName(false);
    setShowLifeAreaPicker(false);
    setShowNewAreaInput(false);
    setNewAreaName("");
    setShowIntervalPicker(false);
    onClose();
  }, [onClose]);

  const handleSaveName = useCallback(() => {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== activity.name) {
      updateActivity.mutate({ id: activity.id, body: { name: trimmed } });
    } else {
      setNameValue(activity.name);
    }
    setEditingName(false);
  }, [nameValue, activity.name, activity.id, updateActivity]);

  const handleSelectLifeArea = useCallback((areaId: string | null) => {
    updateActivity.mutate({
      id: activity.id,
      body: { lifeAreaId: areaId },
    });
    setShowLifeAreaPicker(false);
  }, [activity.id, updateActivity]);

  const handleCreateAndSelectArea = useCallback(() => {
    const trimmed = newAreaName.trim();
    if (!trimmed) return;
    createLifeArea.mutate(
      { name: trimmed },
      {
        onSuccess: (response) => {
          updateActivity.mutate({
            id: activity.id,
            body: { lifeAreaId: response.data.id },
          });
          setNewAreaName("");
          setShowNewAreaInput(false);
          setShowLifeAreaPicker(false);
        },
      }
    );
  }, [newAreaName, createLifeArea, updateActivity, activity.id]);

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

  const handleTransition = useCallback(
    (toState: ActivityState) => {
      transitionMutation.mutate({
        id: activity.id,
        body: { toState },
      });
    },
    [activity.id, transitionMutation]
  );

  const handleDeleteConfirm = useCallback(() => {
    deleteActivityMutation.mutate(activity.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/");
        }
      },
    });
  }, [activity.id, deleteActivityMutation, router]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.sheetOverlay} dataSet={{ component: "EditActivitySheet" }}>
        <Pressable style={styles.sheetBackdrop} onPress={handleClose} />
        <View style={styles.sheetContainer}>
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetContent}
            bounces={false}
          >
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Settings & Actions</Text>
        <Pressable onPress={handleClose} style={styles.closeButton}>
          <FontAwesome
            name="times"
            size={18}
            color={Colors.light.textSecondary}
          />
        </Pressable>
      </View>

      {/* ─── Settings ─────────────────────────────── */}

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

      {/* Life Area field */}
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Life Area</Text>
        {showLifeAreaPicker ? (
          <View>
            <View style={styles.areaChipContainer}>
              {lifeAreas.map((area) => {
                const color = resolveLifeAreaColor(area);
                const isSelected = activity.lifeAreaId === area.id;
                return (
                  <Pressable
                    key={area.id}
                    style={[
                      styles.areaChip,
                      { borderColor: color.accent + "60" },
                      isSelected && {
                        backgroundColor: color.tint,
                        borderColor: color.accent,
                      },
                    ]}
                    onPress={() => handleSelectLifeArea(isSelected ? null : area.id)}
                  >
                    <View
                      style={[styles.areaChipDot, { backgroundColor: color.accent }]}
                    />
                    <Text
                      style={[
                        styles.areaChipText,
                        isSelected && { color: color.accent, fontWeight: "600" },
                      ]}
                    >
                      {area.name}
                    </Text>
                    {isSelected ? (
                      <FontAwesome name="check" size={12} color={color.accent} style={{ marginLeft: 4 }} />
                    ) : null}
                  </Pressable>
                );
              })}
              {!showNewAreaInput ? (
                <Pressable
                  style={[styles.areaChip, { borderStyle: "dashed", borderColor: Colors.light.textMuted }]}
                  onPress={() => {
                    setShowNewAreaInput(true);
                    setTimeout(() => newAreaInputRef.current?.focus(), 100);
                  }}
                >
                  <FontAwesome name="plus" size={12} color={Colors.light.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={[styles.areaChipText, { color: Colors.light.textSecondary }]}>New area</Text>
                </Pressable>
              ) : null}
            </View>
            {showNewAreaInput ? (
              <View style={styles.inputRow}>
                <TextInput
                  ref={newAreaInputRef}
                  style={[styles.textInput, { marginTop: Spacing.sm }]}
                  value={newAreaName}
                  onChangeText={setNewAreaName}
                  onSubmitEditing={handleCreateAndSelectArea}
                  placeholder="e.g., Music, Health, Projects"
                  placeholderTextColor={Colors.light.textMuted}
                  returnKeyType="done"
                  autoCapitalize="sentences"
                  maxLength={50}
                />
              </View>
            ) : null}
            {activity.lifeAreaId ? (
              <Pressable onPress={() => handleSelectLifeArea(null)} style={{ marginTop: Spacing.sm }}>
                <Text style={[styles.fieldValue, { color: Colors.light.textMuted, fontSize: 13 }]}>Remove life area</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Pressable onPress={() => setShowLifeAreaPicker(true)}>
            <Text
              style={[
                styles.fieldValue,
                !activity.lifeAreaId && styles.fieldPlaceholder,
              ]}
            >
              {lifeAreas.find((a) => a.id === activity.lifeAreaId)?.name || "Add a life area"}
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

      {/* Save confirmation */}
      {updateActivity.isPending ? (
        <Text style={styles.savingText}>Saving…</Text>
      ) : null}
      {updateActivity.error ? (
        <Text style={styles.errorText}>
          {updateActivity.error.message || "Couldn't save — try again"}
        </Text>
      ) : null}

      {/* ─── State Transitions ────────────────────── */}
      {transitions.length > 0 ? (
        <View style={styles.transitionsSection}>
          <Text style={styles.transitionsLabel}>Move this activity</Text>
          {transitions.map((transition) => (
            <Pressable
              key={transition.toState}
              style={({ pressed }) => [
                styles.transitionButton,
                pressed && styles.transitionButtonPressed,
              ]}
              onPress={() => handleTransition(transition.toState)}
              disabled={transitionMutation.isPending}
            >
              <FontAwesome
                name={transition.icon}
                size={16}
                color={transition.color}
                style={styles.transitionIcon}
              />
              <Text
                style={[styles.transitionLabel, { color: transition.color }]}
                numberOfLines={2}
              >
                {transition.label}
              </Text>
            </Pressable>
          ))}

          {transitionMutation.isPending ? (
            <Text style={styles.savingText}>Updating…</Text>
          ) : null}
          {transitionMutation.error ? (
            <Text style={styles.errorText}>
              {transitionMutation.error.message || "Couldn't update — try again"}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* ─── Danger Zone ──────────────────────────── */}
      <View style={styles.dangerZone}>
        <Pressable
          style={styles.deleteButton}
          onPress={() => setShowDeleteConfirm(true)}
        >
          <FontAwesome
            name="trash-o"
            size={14}
            color={Colors.light.danger}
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

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // ─── Bottom Sheet ──────────────────────────────
  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  sheetContainer: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    maxHeight: "85%",
    minHeight: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
  },
  closeButton: {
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
  fieldValue: {
    ...Typography.body,
    color: Colors.light.text,
    paddingVertical: Spacing.xs,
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
    borderRadius: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  areaChipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  areaChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  areaChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.sm,
  },
  areaChipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
  presetList: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.sm,
    overflow: "hidden",
  },
  presetItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  presetItemSelected: {
    backgroundColor: `${Colors.light.tint}10`,
  },
  presetLabel: {
    ...Typography.body,
    color: Colors.light.text,
  },
  presetLabelSelected: {
    color: Colors.light.tint,
    fontWeight: "600",
  },
  savingText: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
    textAlign: "center",
  },
  errorText: {
    ...Typography.metadata,
    color: Colors.light.danger,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },

  // ─── Transitions ──────────────────────────────
  transitionsSection: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  transitionsLabel: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.md,
  },
  transitionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Spacing.cardRadius,
    backgroundColor: Colors.light.surfaceRaised,
    marginBottom: Spacing.sm,
  },
  transitionButtonPressed: {
    opacity: 0.7,
  },
  transitionIcon: {
    marginRight: Spacing.md,
    width: 20,
    textAlign: "center",
  },
  transitionLabel: {
    ...Typography.caption,
    flex: 1,
  },

  // ─── Danger Zone ──────────────────────────────
  dangerZone: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
  },
  deleteIcon: {
    marginRight: Spacing.sm,
  },
  deleteText: {
    ...Typography.caption,
    color: Colors.light.danger,
  },

  // ─── Delete Confirmation Modal ─────────────────
  confirmOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    padding: Spacing.xxxl,
  },
  confirmSheet: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.lg,
    padding: Spacing.xxl,
    width: "100%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  confirmTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  confirmBody: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },
  confirmDeleteButton: {
    backgroundColor: Colors.light.danger,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  confirmDeleteButtonDisabled: {
    opacity: 0.5,
  },
  confirmDeleteText: {
    color: "#ffffff",
    ...Typography.bodyEmphasis,
  },
  confirmCancelButton: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  confirmCancelText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
});
