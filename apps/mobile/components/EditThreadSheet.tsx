/**
 * EditThreadSheet — the admin bottom sheet for the Thread Detail screen.
 *
 * Opened via the "⋯" header button. Contains:
 *   - Settings: name, category, gentle interval
 *   - Transitions: valid state changes with calm copy
 *   - Danger zone: delete thread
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
  Dimensions,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useUpdateThread, useDeleteThread, useTransitionThread, useMergeThreads } from "@/hooks/use-threads";
import { useThreads } from "@/hooks/use-threads";
import { useLifeAreas, useCreateLifeArea } from "@/hooks/use-life-areas";
import { resolveLifeAreaColor } from "@/lib/life-areas";
import type { Thread, ThreadState, LifeArea } from "@/lib/api/types";
import { BottomSheet } from "@/components/BottomSheet";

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
  toState: ThreadState;
  label: string;
  icon: ComponentProps<typeof FontAwesome>["name"];
  color: string;
}

const TRANSITION_MAP: Record<ThreadState, TransitionOption[]> = {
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

interface EditThreadSheetProps {
  thread: Thread;
  visible: boolean;
  onClose: () => void;
}

export function EditThreadSheet({ thread, visible, onClose }: EditThreadSheetProps) {
  const router = useRouter();
  const updateThread = useUpdateThread();
  const deleteThreadMutation = useDeleteThread();
  const transitionMutation = useTransitionThread();
  const mergeThreadsMutation = useMergeThreads();
  const createLifeArea = useCreateLifeArea();
  const lifeAreaQuery = useLifeAreas();
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];
  const allThreadsQuery = useThreads({ limit: 100 });
  const mergeableThreads = (allThreadsQuery.data?.data ?? []).filter(
    (t) => t.id !== thread.id && t.state !== "archived"
  );

  const [editingName, setEditingName] = useState(false);
  const [showLifeAreaPicker, setShowLifeAreaPicker] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [showNewAreaInput, setShowNewAreaInput] = useState(false);
  const [nameValue, setNameValue] = useState(thread.name);
  const [showIntervalPicker, setShowIntervalPicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMergePicker, setShowMergePicker] = useState(false);
  const [showMergeConfirm, setShowMergeConfirm] = useState(false);
  const [selectedMergeIds, setSelectedMergeIds] = useState<Set<string>>(new Set());

  const nameInputRef = useRef<TextInput>(null);
  const newAreaInputRef = useRef<TextInput>(null);

  const transitions = TRANSITION_MAP[thread.state] ?? [];

  const handleSaveName = useCallback(() => {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== thread.name) {
      updateThread.mutate({ id: thread.id, body: { name: trimmed } });
    } else {
      setNameValue(thread.name);
    }
    setEditingName(false);
  }, [nameValue, thread.name, thread.id, updateThread]);

  const handleClose = useCallback(() => {
    // Commit any in-progress name edit before closing (pattern: backdrop tap = save then close)
    handleSaveName();
    setEditingName(false);
    setShowLifeAreaPicker(false);
    setShowNewAreaInput(false);
    setNewAreaName("");
    setShowIntervalPicker(false);
    setShowMergePicker(false);
    setShowMergeConfirm(false);
    setSelectedMergeIds(new Set());
    onClose();
  }, [onClose, handleSaveName]);

  const handleMergeConfirm = useCallback(() => {
    mergeThreadsMutation.mutate(
      { targetId: thread.id, body: { sourceThreadIds: [...selectedMergeIds] } },
      {
        onSuccess: () => {
          setShowMergeConfirm(false);
          setShowMergePicker(false);
          setSelectedMergeIds(new Set());
          onClose();
        },
      }
    );
  }, [thread.id, selectedMergeIds, mergeThreadsMutation, onClose]);

  const handleSelectLifeArea = useCallback((areaId: string | null) => {
    updateThread.mutate({
      id: thread.id,
      body: { lifeAreaId: areaId },
    });
    setShowLifeAreaPicker(false);
  }, [thread.id, updateThread]);

  const handleCreateAndSelectArea = useCallback(() => {
    const trimmed = newAreaName.trim();
    if (!trimmed) return;
    createLifeArea.mutate(
      { name: trimmed },
      {
        onSuccess: (response) => {
          updateThread.mutate({
            id: thread.id,
            body: { lifeAreaId: response.data.id },
          });
          setNewAreaName("");
          setShowNewAreaInput(false);
          setShowLifeAreaPicker(false);
        },
      }
    );
  }, [newAreaName, createLifeArea, updateThread, thread.id]);

  const handleSelectInterval = useCallback(
    (days: number | undefined) => {
      if (days !== thread.gentleIntervalDays) {
        updateThread.mutate({
          id: thread.id,
          body: { gentleIntervalDays: days },
        });
      }
      setShowIntervalPicker(false);
    },
    [thread.gentleIntervalDays, thread.id, updateThread]
  );

  /** Collapse all expanded editors (and commit name). Use before opening one editor so only one is open at a time. */
  const handleCollapseAllEditors = useCallback(() => {
    handleSaveName();
    setEditingName(false);
    setShowLifeAreaPicker(false);
    setShowNewAreaInput(false);
    setShowIntervalPicker(false);
  }, [handleSaveName]);

  const handleStartEditName = useCallback(() => {
    handleCollapseAllEditors();
    setNameValue(thread.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  }, [thread.name, handleCollapseAllEditors]);

  const handleTransition = useCallback(
    (toState: ThreadState) => {
      transitionMutation.mutate({
        id: thread.id,
        body: { toState },
      });
    },
    [thread.id, transitionMutation]
  );

  const handleDeleteConfirm = useCallback(() => {
    deleteThreadMutation.mutate(thread.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/");
        }
      },
    });
  }, [thread.id, deleteThreadMutation, router]);

  /** Tap outside any expanded editor: commit name (if editing) and collapse all pickers (pattern: tap outside edit area = same as blur). */
  const handleTapOutsideContent = handleCollapseAllEditors;

  const scrollMaxHeight = Dimensions.get("window").height * 0.85;

  return (
    <>
      <BottomSheet visible={visible} onClose={handleClose}>
        <ScrollView
          style={[styles.sheetScroll, { maxHeight: scrollMaxHeight }]}
          contentContainerStyle={styles.sheetContent}
          bounces={false}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={handleTapOutsideContent} style={styles.tapOutsideTarget}>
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
            <Text style={styles.fieldValue}>{thread.name}</Text>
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
                const isSelected = thread.lifeAreaId === area.id;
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
            {thread.lifeAreaId ? (
              <Pressable onPress={() => handleSelectLifeArea(null)} style={{ marginTop: Spacing.sm }}>
                <Text style={[styles.fieldValue, { color: Colors.light.textMuted, fontSize: 13 }]}>Remove life area</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Pressable
            onPress={() => {
              handleCollapseAllEditors();
              setShowLifeAreaPicker(true);
            }}
          >
            <Text
              style={[
                styles.fieldValue,
                !thread.lifeAreaId && styles.fieldPlaceholder,
              ]}
            >
              {lifeAreas.find((a) => a.id === thread.lifeAreaId)?.name || "Add a life area"}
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
                preset.days === thread.gentleIntervalDays ||
                (preset.days === undefined &&
                  (thread.gentleIntervalDays === undefined ||
                    thread.gentleIntervalDays === null));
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
          <Pressable
            onPress={() => {
              handleCollapseAllEditors();
              setShowIntervalPicker(true);
            }}
          >
            <Text style={styles.fieldValue}>
              {getIntervalLabel(thread.gentleIntervalDays)}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Save confirmation */}
      {updateThread.isPending ? (
        <Text style={styles.savingText}>Saving…</Text>
      ) : null}
      {updateThread.error ? (
        <Text style={styles.errorText}>
          {updateThread.error.message || "Couldn't save — try again"}
        </Text>
      ) : null}

      {/* ─── State Transitions ────────────────────── */}
      {transitions.length > 0 ? (
        <View style={styles.transitionsSection}>
          <Text style={styles.transitionsLabel}>Move this thread</Text>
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
          style={styles.mergeButton}
          onPress={() => {
            setSelectedMergeIds(new Set());
            setShowMergePicker(true);
          }}
        >
          <FontAwesome
            name="compress"
            size={14}
            color={Colors.light.textSecondary}
            style={styles.deleteIcon}
          />
          <Text style={styles.mergeText}>Merge threads into this one</Text>
        </Pressable>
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
          <Text style={styles.deleteText}>Remove this thread</Text>
        </Pressable>
      </View>
          </Pressable>
        </ScrollView>
      </BottomSheet>

      {/* Merge picker modal */}
      <Modal
        visible={showMergePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMergePicker(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmSheet, { maxHeight: "80%" }]}>
            <Text style={styles.confirmTitle}>Merge into "{thread.name}"</Text>
            <Text style={[styles.confirmBody, { marginBottom: Spacing.md }]}>
              Select threads to absorb. Their touchpoints and objectives will move here; they will be archived.
            </Text>
            <ScrollView style={{ maxHeight: 280 }} bounces={false}>
              {mergeableThreads.length === 0 ? (
                <Text style={[styles.confirmBody, { marginBottom: 0 }]}>No other threads available.</Text>
              ) : (
                mergeableThreads.map((t) => {
                  const selected = selectedMergeIds.has(t.id);
                  const area = lifeAreas.find((la) => la.id === t.lifeAreaId);
                  return (
                    <Pressable
                      key={t.id}
                      style={[styles.mergePickerRow, selected && styles.mergePickerRowSelected]}
                      onPress={() => {
                        setSelectedMergeIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(t.id)) next.delete(t.id);
                          else next.add(t.id);
                          return next;
                        });
                      }}
                    >
                      <View style={styles.mergePickerRowText}>
                        <Text style={styles.mergePickerName}>{t.name}</Text>
                        {area ? (
                          <Text style={styles.mergePickerArea}>{area.name}</Text>
                        ) : null}
                      </View>
                      <FontAwesome
                        name={selected ? "check-square" : "square-o"}
                        size={18}
                        color={selected ? Colors.light.tint : Colors.light.textMuted}
                      />
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
            <Pressable
              style={[
                styles.confirmDeleteButton,
                { backgroundColor: Colors.light.tint, marginTop: Spacing.lg },
                selectedMergeIds.size === 0 && styles.confirmDeleteButtonDisabled,
              ]}
              onPress={() => {
                setShowMergePicker(false);
                setShowMergeConfirm(true);
              }}
              disabled={selectedMergeIds.size === 0}
            >
              <Text style={styles.confirmDeleteText}>
                Continue ({selectedMergeIds.size} selected)
              </Text>
            </Pressable>
            <Pressable
              style={styles.confirmCancelButton}
              onPress={() => setShowMergePicker(false)}
            >
              <Text style={styles.confirmCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Merge confirmation modal */}
      <Modal
        visible={showMergeConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMergeConfirm(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmSheet}>
            <Text style={styles.confirmTitle}>Merge {selectedMergeIds.size} thread{selectedMergeIds.size === 1 ? "" : "s"}?</Text>
            <Text style={styles.confirmBody}>
              Touchpoints and objectives from the selected threads will be moved into "{thread.name}". Those threads will be archived.
            </Text>
            {mergeThreadsMutation.error ? (
              <Text style={styles.errorText}>
                {mergeThreadsMutation.error.message || "Couldn't merge — try again"}
              </Text>
            ) : null}
            <Pressable
              style={[
                styles.confirmDeleteButton,
                { backgroundColor: Colors.light.tint },
                mergeThreadsMutation.isPending && styles.confirmDeleteButtonDisabled,
              ]}
              onPress={handleMergeConfirm}
              disabled={mergeThreadsMutation.isPending}
            >
              <Text style={styles.confirmDeleteText}>
                {mergeThreadsMutation.isPending ? "Merging…" : "Yes, merge"}
              </Text>
            </Pressable>
            <Pressable
              style={styles.confirmCancelButton}
              onPress={() => {
                setShowMergeConfirm(false);
                setShowMergePicker(true);
              }}
              disabled={mergeThreadsMutation.isPending}
            >
              <Text style={styles.confirmCancelText}>Go back</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Delete confirmation modal — sibling to BottomSheet */}
      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmSheet}>
            <Text style={styles.confirmTitle}>Remove this thread?</Text>
            <Text style={styles.confirmBody}>
              Your touchpoint history and objectives will be gone. This can't be undone.
            </Text>

            {deleteThreadMutation.error ? (
              <Text style={styles.errorText}>
                {deleteThreadMutation.error.message || "Couldn't delete — try again"}
              </Text>
            ) : null}

            <Pressable
              style={[
                styles.confirmDeleteButton,
                deleteThreadMutation.isPending && styles.confirmDeleteButtonDisabled,
              ]}
              onPress={handleDeleteConfirm}
              disabled={deleteThreadMutation.isPending}
            >
              <Text style={styles.confirmDeleteText}>
                {deleteThreadMutation.isPending ? "Removing…" : "Yes, remove it"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.confirmCancelButton}
              onPress={() => setShowDeleteConfirm(false)}
              disabled={deleteThreadMutation.isPending}
            >
              <Text style={styles.confirmCancelText}>Keep it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  // ─── Sheet body (chrome from BottomSheet; we keep scroll + content layout) ─
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetContent: {
    paddingBottom: Spacing.md,
  },
  tapOutsideTarget: {
    flexGrow: 1,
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
  mergeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
  },
  mergeText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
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
  mergePickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  mergePickerRowSelected: {
    backgroundColor: `${Colors.light.tint}12`,
  },
  mergePickerRowText: {
    flex: 1,
    marginRight: Spacing.md,
  },
  mergePickerName: {
    ...Typography.body,
    color: Colors.light.text,
  },
  mergePickerArea: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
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
