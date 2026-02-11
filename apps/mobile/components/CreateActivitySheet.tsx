/**
 * Create Activity Sheet — modal bottom sheet for creating a new activity.
 *
 * Three-step flow:
 *  1. Fork choice: "Something I'm doing" (active) or "An idea for later" (idea)
 *  2. Name input with confirm button
 *  3. Optional life area picker (skip always available)
 *
 * Designed for minimal friction — skip adds < 1 second to the flow.
 * After creation, navigates to the new activity's detail screen.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useCreateActivity } from "@/hooks/use-activities";
import { useActivitiesByLifeArea } from "@/hooks/use-life-areas";
import { getLifeAreaColor } from "@/lib/life-areas";
import type { ActivityState } from "@/lib/api/types";

interface CreateActivitySheetProps {
  visible: boolean;
  onClose: () => void;
}

type Step = "choose" | "name" | "area";

export function CreateActivitySheet({
  visible,
  onClose,
}: CreateActivitySheetProps) {
  const router = useRouter();
  const createActivity = useCreateActivity();
  const { uniqueAreaNames } = useActivitiesByLifeArea();

  const [step, setStep] = useState<Step>("choose");
  const [selectedState, setSelectedState] = useState<ActivityState>("active");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [newAreaName, setNewAreaName] = useState("");
  const [showNewAreaInput, setShowNewAreaInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<TextInput>(null);
  const newAreaInputRef = useRef<TextInput>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Animate in when visible
  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      slideAnim.setValue(0);
    }
  }, [visible, slideAnim]);

  // Auto-focus name input when moving to step 2
  useEffect(() => {
    if (step === "name") {
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // Auto-focus new area input when shown
  useEffect(() => {
    if (showNewAreaInput) {
      const timer = setTimeout(() => {
        newAreaInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showNewAreaInput]);

  const resetState = useCallback(() => {
    setStep("choose");
    setSelectedState("active");
    setName("");
    setCategory(undefined);
    setNewAreaName("");
    setShowNewAreaInput(false);
    setError(null);
    createActivity.reset();
  }, [createActivity]);

  const handleClose = useCallback(() => {
    resetState();
    onClose();
  }, [resetState, onClose]);

  const handleChoose = useCallback((state: ActivityState) => {
    setSelectedState(state);
    setStep("name");
  }, []);

  const handleNameNext = useCallback(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give it a name — even a short one works");
      return;
    }
    setError(null);
    setStep("area");
  }, [name]);

  const handleSelectArea = useCallback((areaName: string) => {
    setCategory(areaName);
    setShowNewAreaInput(false);
    setNewAreaName("");
  }, []);

  /**
   * Create the activity. Accepts an optional category override so callers
   * can bypass the async state update (e.g. auto-continue from new area input).
   */
  const doCreate = useCallback(
    (categoryOverride?: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      const finalCategory = categoryOverride ?? category ?? undefined;

      createActivity.mutate(
        {
          name: trimmed,
          state: selectedState,
          category: finalCategory || undefined,
        },
        {
          onSuccess: (response) => {
            const newId = response.data.id;
            handleClose();
            router.push(`/activity/${newId}`);
          },
          onError: (err) => {
            setError(err.message || "Something went wrong — try again");
          },
        }
      );
    },
    [name, selectedState, category, createActivity, handleClose, router]
  );

  /**
   * When a new area name is confirmed (keyboard return or checkmark),
   * auto-proceed to activity creation with that area.
   */
  const handleNewAreaConfirm = useCallback(() => {
    const trimmed = newAreaName.trim();
    if (trimmed) {
      setCategory(trimmed);
      setShowNewAreaInput(false);
      setNewAreaName("");
      // Auto-create — no extra "Start tracking" tap needed
      doCreate(trimmed);
    }
  }, [newAreaName, doCreate]);

  /** Explicit create tap (for existing area selection or skip). */
  const handleCreate = useCallback(() => {
    doCreate();
  }, [doCreate]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        dataSet={{ component: "CreateActivitySheet" }}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY }] }]}
        >
          {/* ─── Step 1: Choose type ─────────────────── */}
          {step === "choose" ? (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>What would you like to add?</Text>

              <Pressable
                style={styles.choiceButton}
                onPress={() => handleChoose("active")}
              >
                <Text style={styles.choiceEmoji}>🚀</Text>
                <View style={styles.choiceContent}>
                  <Text style={styles.choiceLabel}>Something I'm doing</Text>
                  <Text style={styles.choiceHint}>
                    An activity you're actively working on
                  </Text>
                </View>
              </Pressable>

              <Pressable
                style={styles.choiceButton}
                onPress={() => handleChoose("idea")}
              >
                <Text style={styles.choiceEmoji}>💡</Text>
                <View style={styles.choiceContent}>
                  <Text style={styles.choiceLabel}>An idea for later</Text>
                  <Text style={styles.choiceHint}>
                    Save it on the shelf — it'll be here when you're ready
                  </Text>
                </View>
              </Pressable>

              <Pressable style={styles.cancelButton} onPress={handleClose}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ─── Step 2: Name input ──────────────────── */}
          {step === "name" ? (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>
                {selectedState === "active"
                  ? "What are you working on?"
                  : "What's the idea?"}
              </Text>

              <TextInput
                ref={nameInputRef}
                style={[styles.nameInput, error ? styles.nameInputError : null]}
                placeholder="Give it a name…"
                placeholderTextColor={Colors.light.textMuted}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError(null);
                }}
                onSubmitEditing={handleNameNext}
                returnKeyType="next"
                autoCapitalize="sentences"
                maxLength={100}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                style={[
                  styles.createButton,
                  !name.trim() && styles.createButtonDisabled,
                ]}
                onPress={handleNameNext}
              >
                <Text style={styles.createButtonText}>Next</Text>
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => setStep("choose")}
              >
                <Text style={styles.cancelText}>Back</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ─── Step 3: Life area picker ────────────── */}
          {step === "area" ? (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>Add to a life area?</Text>
              <Text style={styles.areaSubtext}>
                Optional — helps organize your activities
              </Text>

              {/* Existing area chips */}
              {uniqueAreaNames.length > 0 ? (
                <ScrollView
                  style={styles.areaChipScroll}
                  contentContainerStyle={styles.areaChipContainer}
                  showsVerticalScrollIndicator={false}
                >
                  {uniqueAreaNames.map((areaName) => {
                    const color = getLifeAreaColor(areaName);
                    const isSelected = category === areaName;
                    return (
                      <Pressable
                        key={areaName}
                        style={[
                          styles.areaChip,
                          { borderColor: color.accent + "60" },
                          isSelected && {
                            backgroundColor: color.tint,
                            borderColor: color.accent,
                          },
                        ]}
                        onPress={() =>
                          handleSelectArea(isSelected ? "" : areaName)
                        }
                      >
                        <View
                          style={[
                            styles.areaChipDot,
                            { backgroundColor: color.accent },
                          ]}
                        />
                        <Text
                          style={[
                            styles.areaChipText,
                            isSelected && { color: color.accent, fontWeight: "600" },
                          ]}
                        >
                          {areaName}
                        </Text>
                        {isSelected ? (
                          <FontAwesome
                            name="check"
                            size={12}
                            color={color.accent}
                            style={styles.areaChipCheck}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}

                  {/* "+ New area" chip */}
                  {!showNewAreaInput ? (
                    <Pressable
                      style={[styles.areaChip, styles.newAreaChip]}
                      onPress={() => {
                        setShowNewAreaInput(true);
                        setCategory(undefined);
                      }}
                    >
                      <FontAwesome
                        name="plus"
                        size={12}
                        color={Colors.light.textSecondary}
                        style={styles.newAreaIcon}
                      />
                      <Text style={styles.newAreaChipText}>New area</Text>
                    </Pressable>
                  ) : null}
                </ScrollView>
              ) : null}

              {/* New area input — shown when no existing areas or "+" tapped */}
              {showNewAreaInput || uniqueAreaNames.length === 0 ? (
                <View style={styles.newAreaRow}>
                  <TextInput
                    ref={newAreaInputRef}
                    style={styles.newAreaInput}
                    placeholder="e.g., Music, Health, Projects"
                    placeholderTextColor={Colors.light.textMuted}
                    value={newAreaName}
                    onChangeText={setNewAreaName}
                    onSubmitEditing={handleNewAreaConfirm}
                    returnKeyType="done"
                    autoCapitalize="sentences"
                    maxLength={50}
                  />
                  {newAreaName.trim() ? (
                    <Pressable
                      style={styles.newAreaConfirmBtn}
                      onPress={handleNewAreaConfirm}
                    >
                      <FontAwesome
                        name="check"
                        size={14}
                        color="#fff"
                      />
                    </Pressable>
                  ) : null}
                  {showNewAreaInput && uniqueAreaNames.length > 0 ? (
                    <Pressable
                      style={styles.newAreaCancelBtn}
                      onPress={() => {
                        setShowNewAreaInput(false);
                        setNewAreaName("");
                      }}
                    >
                      <Text style={styles.newAreaCancelText}>Cancel</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* Selected area display */}
              {category ? (
                <View style={styles.selectedArea}>
                  <Text style={styles.selectedAreaLabel}>
                    Life area:{" "}
                    <Text style={styles.selectedAreaName}>{category}</Text>
                  </Text>
                </View>
              ) : null}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* Create button */}
              <Pressable
                style={[
                  styles.createButton,
                  createActivity.isPending && styles.createButtonDisabled,
                ]}
                onPress={handleCreate}
                disabled={createActivity.isPending}
              >
                <Text style={styles.createButtonText}>
                  {createActivity.isPending
                    ? "Creating…"
                    : selectedState === "active"
                      ? "Start tracking"
                      : "Save idea"}
                </Text>
              </Pressable>

              {/* Skip */}
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setCategory(undefined);
                  handleCreate();
                }}
                disabled={createActivity.isPending}
              >
                <Text style={styles.skipText}>
                  {category ? "Back" : "Skip — add one later"}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === "ios" ? 40 : Spacing.xxl,
    paddingHorizontal: Spacing.screenPadding,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    maxHeight: "80%",
  },
  stepContainer: {
    paddingTop: Spacing.sm,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    marginBottom: Spacing.xl,
    textAlign: "center",
  },
  choiceButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.background,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  choiceEmoji: {
    fontSize: 28,
    marginRight: Spacing.lg,
  },
  choiceContent: {
    flex: 1,
  },
  choiceLabel: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    marginBottom: 2,
  },
  choiceHint: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    marginBottom: Spacing.sm,
  },
  nameInputError: {
    borderColor: Colors.light.warning,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.light.warning,
    marginBottom: Spacing.sm,
  },
  createButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createButtonText: {
    color: "#ffffff",
    ...Typography.bodyEmphasis,
  },
  cancelButton: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
    marginTop: Spacing.xs,
  },
  cancelText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  skipText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },

  // ─── Area Picker ──────────────────────────────
  areaSubtext: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginBottom: Spacing.lg,
    marginTop: -Spacing.md,
  },
  areaChipScroll: {
    maxHeight: 200,
    marginBottom: Spacing.md,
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
  areaChipCheck: {
    marginLeft: Spacing.xs,
  },
  newAreaChip: {
    borderStyle: "dashed",
    borderColor: Colors.light.textMuted,
  },
  newAreaIcon: {
    marginRight: Spacing.sm,
  },
  newAreaChipText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },

  // ─── New Area Input ───────────────────────────
  newAreaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  newAreaInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  newAreaConfirmBtn: {
    marginLeft: Spacing.sm,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.md,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  newAreaCancelBtn: {
    marginLeft: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  newAreaCancelText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },

  // ─── Selected Area ────────────────────────────
  selectedArea: {
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  selectedAreaLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  selectedAreaName: {
    fontWeight: "600",
    color: Colors.light.text,
  },
});
