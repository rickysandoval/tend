/**
 * Create Activity Sheet — modal bottom sheet for creating activities or logging touches.
 *
 * Flows:
 *  A. Create activity:
 *    1. Fork choice: "Something I'm doing" / "An idea for later" / "Log a touch"
 *    2. Name input with confirm button
 *    3. Optional life area picker
 *  B. Log a touch:
 *    1. Fork choice (same step 1)
 *    2. Pick an activity from active list
 *    3. Quick Touch or add a note
 *
 * Designed for minimal friction.
 * After activity creation, navigates to new activity's detail screen.
 * After logging a touch, closes the sheet.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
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
import { useCreateActivity, useActivities } from "@/hooks/use-activities";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { useLifeAreas, useCreateLifeArea } from "@/hooks/use-life-areas";
import {
  resolveLifeAreaColor,
  getLifeAreaColor,
  groupActivitiesByLifeArea,
  type LifeAreaGroup,
} from "@/lib/life-areas";
import { formatLastTouched } from "@/lib/activity-helpers";
import type { Activity, ActivityState, LifeArea } from "@/lib/api/types";

interface CreateActivitySheetProps {
  visible: boolean;
  onClose: () => void;
}

type Step = "choose" | "name" | "area" | "pick-activity" | "touch-action";

export function CreateActivitySheet({
  visible,
  onClose,
}: CreateActivitySheetProps) {
  const router = useRouter();
  const createActivity = useCreateActivity();
  const createTouchpoint = useCreateTouchpoint();
  const createLifeArea = useCreateLifeArea();
  const lifeAreaQuery = useLifeAreas();
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];
  const activitiesQuery = useActivities();
  const allActivities: Activity[] = activitiesQuery.data?.data ?? [];
  // Show active activities first, then ideas — skip completed/archived
  const touchableActivities = allActivities.filter(
    (a) => a.state === "active" || a.state === "idea"
  );
  const canLogTouch = touchableActivities.length > 0;

  const [step, setStep] = useState<Step>("choose");
  const [selectedState, setSelectedState] = useState<ActivityState>("active");
  const [name, setName] = useState("");
  const [selectedLifeAreaId, setSelectedLifeAreaId] = useState<string | undefined>(undefined);
  const [newAreaName, setNewAreaName] = useState("");
  const [showNewAreaInput, setShowNewAreaInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Touch logging state
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [touchNote, setTouchNote] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [activitySearch, setActivitySearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  // Filter by search, group by life area, sort alphabetically within each group
  const filteredAndGrouped = useMemo((): (LifeAreaGroup & { activities: Activity[] })[] => {
    const searchLower = activitySearch.toLowerCase().trim();
    const filtered = searchLower
      ? touchableActivities.filter((a) =>
          a.name.toLowerCase().includes(searchLower)
        )
      : touchableActivities;
    const groups = groupActivitiesByLifeArea(filtered, lifeAreas);
    return groups.map((g: LifeAreaGroup) => ({
      ...g,
      activities: [...g.activities].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
      ),
    }));
  }, [touchableActivities, activitySearch, lifeAreas]);

  const nameInputRef = useRef<TextInput>(null);
  const newAreaInputRef = useRef<TextInput>(null);
  const touchNoteInputRef = useRef<TextInput>(null);
  const activitySearchRef = useRef<TextInput>(null);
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

  // Auto-focus activity search when entering pick step
  useEffect(() => {
    if (step === "pick-activity") {
      const timer = setTimeout(() => {
        activitySearchRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // Auto-focus note input when shown
  useEffect(() => {
    if (showNoteInput && step === "touch-action") {
      const timer = setTimeout(() => {
        touchNoteInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showNoteInput, step]);

  const resetState = useCallback(() => {
    setStep("choose");
    setSelectedState("active");
    setName("");
    setSelectedLifeAreaId(undefined);
    setNewAreaName("");
    setShowNewAreaInput(false);
    setError(null);
    setSelectedActivity(null);
    setTouchNote("");
    setShowNoteInput(false);
    setActivitySearch("");
    createActivity.reset();
    createTouchpoint.reset();
  }, [createActivity, createTouchpoint]);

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

  const handleSelectArea = useCallback((areaId: string | undefined) => {
    setSelectedLifeAreaId(areaId);
    setShowNewAreaInput(false);
    setNewAreaName("");
  }, []);

  /**
   * Create the activity. Accepts an optional lifeAreaId override so callers
   * can bypass the async state update (e.g. auto-continue from new area input).
   */
  const doCreate = useCallback(
    (lifeAreaIdOverride?: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      const finalLifeAreaId = lifeAreaIdOverride ?? selectedLifeAreaId ?? undefined;

      createActivity.mutate(
        {
          name: trimmed,
          state: selectedState,
          lifeAreaId: finalLifeAreaId || undefined,
        },
        {
          onSuccess: (response) => {
            const newId = response.data.id;
            handleClose();
            router.push(`/thread/${newId}`);
          },
          onError: (err) => {
            setError(err.message || "Something went wrong — try again");
          },
        }
      );
    },
    [name, selectedState, selectedLifeAreaId, createActivity, handleClose, router]
  );

  const createWithNewArea = useCallback(
    (areaName: string) => {
      const trimmed = areaName.trim();
      if (!trimmed) {
        doCreate();
        return;
      }

      setShowNewAreaInput(false);
      setNewAreaName("");

      // Create or find the life area, then create the activity.
      createLifeArea.mutate(
        { name: trimmed },
        {
          onSuccess: (response) => {
            const areaId = response.data.id;
            setSelectedLifeAreaId(areaId);
            doCreate(areaId);
          },
          onError: (err) => {
            setError(err.message || "Could not create life area — try again");
          },
        }
      );
    },
    [createLifeArea, doCreate]
  );

  /**
   * When a new area name is confirmed (keyboard return or checkmark),
   * auto-create activity with that area.
   */
  const handleNewAreaConfirm = useCallback(() => {
    createWithNewArea(newAreaName);
  }, [newAreaName, createWithNewArea]);

  /** Explicit create tap (for existing area selection or skip). */
  const handleCreate = useCallback(() => {
    // If a new area is currently typed, "Start tracking" should also create it.
    if (newAreaName.trim()) {
      createWithNewArea(newAreaName);
      return;
    }
    doCreate();
  }, [newAreaName, createWithNewArea, doCreate]);

  // ─── Touch Logging Handlers ───────────────────────

  const handlePickActivity = useCallback((activity: Activity) => {
    setSelectedActivity(activity);
    setStep("touch-action");
  }, []);

  const handleQuickTouch = useCallback(() => {
    if (!selectedActivity) return;
    createTouchpoint.mutate(
      {
        activityId: selectedActivity.id,
        timestamp: new Date().toISOString(),
        source: "manual",
      },
      {
        onSuccess: () => handleClose(),
        onError: (err) => setError(err.message || "Couldn't log touch — try again"),
      }
    );
  }, [selectedActivity, createTouchpoint, handleClose]);

  const handleTouchWithNote = useCallback(() => {
    if (!selectedActivity) return;
    const trimmedNote = touchNote.trim();
    if (!trimmedNote) {
      setError("Add a note or use Quick Touch instead");
      return;
    }
    createTouchpoint.mutate(
      {
        activityId: selectedActivity.id,
        timestamp: new Date().toISOString(),
        note: trimmedNote,
        source: "manual",
      },
      {
        onSuccess: () => handleClose(),
        onError: (err) => setError(err.message || "Couldn't log touch — try again"),
      }
    );
  }, [selectedActivity, touchNote, createTouchpoint, handleClose]);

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
              <Text style={styles.title}>What would you like to do?</Text>

              {canLogTouch ? (
                <Pressable
                  style={styles.choiceButton}
                  onPress={() => setStep("pick-activity")}
                >
                  <Text style={styles.choiceEmoji}>✋</Text>
                  <View style={styles.choiceContent}>
                    <Text style={styles.choiceLabel}>Log a touch</Text>
                    <Text style={styles.choiceHint}>
                      Record a moment with an existing thread
                    </Text>
                  </View>
                </Pressable>
              ) : null}

              <Pressable
                style={styles.choiceButton}
                onPress={() => handleChoose("active")}
              >
                <Text style={styles.choiceEmoji}>🚀</Text>
                <View style={styles.choiceContent}>
                  <Text style={styles.choiceLabel}>Something I'm doing</Text>
                  <Text style={styles.choiceHint}>
                    A thread you're actively working on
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
                Optional — helps organize your threads
              </Text>

              {/* Existing area chips */}
              {lifeAreas.length > 0 ? (
                <ScrollView
                  style={styles.areaChipScroll}
                  contentContainerStyle={styles.areaChipContainer}
                  showsVerticalScrollIndicator={false}
                >
                  {lifeAreas.map((area) => {
                    const color = resolveLifeAreaColor(area);
                    const isSelected = selectedLifeAreaId === area.id;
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
                        onPress={() => handleSelectArea(isSelected ? undefined : area.id)}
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
                          {area.name}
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
                        setSelectedLifeAreaId(undefined);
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
              {showNewAreaInput || lifeAreas.length === 0 ? (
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
                  {showNewAreaInput && lifeAreas.length > 0 ? (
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
              {selectedLifeAreaId ? (
                <View style={styles.selectedArea}>
                  <Text style={styles.selectedAreaLabel}>
                    Life area:{" "}
                    <Text style={styles.selectedAreaName}>
                      {lifeAreas.find((a) => a.id === selectedLifeAreaId)?.name ?? "Selected"}
                    </Text>
                  </Text>
                </View>
              ) : null}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* Create button */}
              <Pressable
                style={[
                  styles.createButton,
                  (createActivity.isPending || createLifeArea.isPending) &&
                    styles.createButtonDisabled,
                ]}
                onPress={handleCreate}
                disabled={createActivity.isPending || createLifeArea.isPending}
              >
                <Text style={styles.createButtonText}>
                  {createActivity.isPending || createLifeArea.isPending
                    ? "Creating…"
                    : selectedState === "active"
                      ? "Start tracking"
                      : "Save idea"}
                </Text>
              </Pressable>

            </View>
          ) : null}

          {/* ─── Step: Pick activity (touch flow) ────── */}
          {step === "pick-activity" ? (
            <View style={[styles.stepContainer, styles.pickActivityStep]}>
              <Text style={styles.title}>Which thread?</Text>

              {touchableActivities.length === 0 ? (
                <View style={styles.emptyPickerContainer}>
                  <Text style={styles.emptyPickerText}>
                    No active threads yet
                  </Text>
                  <Text style={styles.emptyPickerHint}>
                    Create one first, then come back to log a touch
                  </Text>
                </View>
              ) : (
                <>
                  {/* Search input — softer focus style to avoid jarring blue outline */}
                  <View
                    style={[
                      styles.searchContainer,
                      searchFocused && styles.searchContainerFocused,
                    ]}
                  >
                    <FontAwesome
                      name="search"
                      size={14}
                      color={Colors.light.textMuted}
                      style={styles.searchIcon}
                    />
                    <TextInput
                      ref={activitySearchRef}
                      style={styles.searchInput}
                      placeholder="Search threads…"
                      placeholderTextColor={Colors.light.textMuted}
                      value={activitySearch}
                      onChangeText={setActivitySearch}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setSearchFocused(false)}
                      returnKeyType="done"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    {activitySearch ? (
                      <Pressable
                        onPress={() => setActivitySearch("")}
                        hitSlop={8}
                        style={styles.searchClear}
                      >
                        <FontAwesome name="times-circle" size={16} color={Colors.light.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>

                  {/* Grouped activity list — fixed height to prevent UI jump when filtering */}
                  <ScrollView
                    style={styles.activityPickerScroll}
                    contentContainerStyle={styles.activityPickerScrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredAndGrouped.map((group) =>
                      group.activities.length > 0 ? (
                        <View key={group.id ?? "other"} style={styles.pickerGroup}>
                          <View
                            style={[
                              styles.pickerGroupHeader,
                              { borderLeftColor: group.color.accent },
                            ]}
                          >
                            <Text style={styles.pickerGroupTitle}>
                              {group.name}
                            </Text>
                          </View>
                          {group.activities.map((activity) => (
                            <Pressable
                              key={activity.id}
                              style={({ pressed }) => [
                                styles.activityPickerItem,
                                pressed && styles.activityPickerItemPressed,
                              ]}
                              onPress={() => handlePickActivity(activity)}
                              accessibilityRole="button"
                              accessibilityLabel={`Select ${activity.name}`}
                            >
                              <Text
                                style={styles.activityPickerName}
                                numberOfLines={1}
                              >
                                {activity.name}
                              </Text>
                              <Text style={styles.activityPickerMeta}>
                                {activity.lastTouchedAt
                                  ? formatLastTouched(activity.lastTouchedAt)
                                  : "New"}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null
                    )}
                    {filteredAndGrouped.every(
                      (g) => g.activities.length === 0
                    ) ? (
                      <Text style={styles.noResultsText}>
                        No threads matching "{activitySearch}"
                      </Text>
                    ) : null}
                  </ScrollView>
                </>
              )}

              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setActivitySearch("");
                  setStep("choose");
                }}
              >
                <Text style={styles.cancelText}>Back</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ─── Step: Touch action (quick / note) ───── */}
          {step === "touch-action" && selectedActivity ? (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>{selectedActivity.name}</Text>
              <Text style={styles.touchSubtext}>
                {selectedActivity.lastTouchedAt
                  ? `Last touched ${formatLastTouched(selectedActivity.lastTouchedAt)}`
                  : "No touch history yet"}
              </Text>

              {/* Quick Touch button */}
              <Pressable
                style={[
                  styles.quickTouchButton,
                  createTouchpoint.isPending && styles.createButtonDisabled,
                ]}
                onPress={handleQuickTouch}
                disabled={createTouchpoint.isPending}
              >
                <FontAwesome name="hand-pointer-o" size={16} color="#ffffff" style={{ marginRight: Spacing.sm }} />
                <Text style={styles.quickTouchText}>
                  {createTouchpoint.isPending && !showNoteInput ? "Logging…" : "Quick Touch"}
                </Text>
              </Pressable>

              {/* Note section */}
              {!showNoteInput ? (
                <Pressable
                  style={styles.addNoteToggle}
                  onPress={() => setShowNoteInput(true)}
                >
                  <FontAwesome name="pencil" size={14} color={Colors.light.textSecondary} style={{ marginRight: Spacing.sm }} />
                  <Text style={styles.addNoteToggleText}>+ Add a note</Text>
                </Pressable>
              ) : (
                <View style={styles.noteSection}>
                  <TextInput
                    ref={touchNoteInputRef}
                    style={styles.noteInput}
                    placeholder="What happened?"
                    placeholderTextColor={Colors.light.textMuted}
                    value={touchNote}
                    onChangeText={(text) => {
                      setTouchNote(text);
                      if (error) setError(null);
                    }}
                    onSubmitEditing={handleTouchWithNote}
                    returnKeyType="done"
                    multiline
                    maxLength={500}
                  />
                  <Pressable
                    style={[
                      styles.createButton,
                      (!touchNote.trim() || createTouchpoint.isPending) && styles.createButtonDisabled,
                    ]}
                    onPress={handleTouchWithNote}
                    disabled={!touchNote.trim() || createTouchpoint.isPending}
                  >
                    <Text style={styles.createButtonText}>
                      {createTouchpoint.isPending && showNoteInput ? "Logging…" : "Touch with Note"}
                    </Text>
                  </Pressable>
                </View>
              )}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setSelectedActivity(null);
                  setTouchNote("");
                  setShowNoteInput(false);
                  setError(null);
                  setActivitySearch("");
                  setStep("pick-activity");
                }}
              >
                <Text style={styles.cancelText}>Back</Text>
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
  pickActivityStep: {
    minHeight: 420,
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

  // ─── Activity Picker (touch flow) ─────────────
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.light.background,
    marginBottom: Spacing.md,
  },
  searchContainerFocused: {
    borderColor: Colors.light.tint + "80",
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    // Softer focus: no jarring browser outline (web), rely on container border
    ...(Platform.OS === "web"
      ? ({ outlineStyle: "none", outlineWidth: 0 } as Record<string, unknown>)
      : {}),
  },
  searchClear: {
    paddingLeft: Spacing.sm,
  },
  noResultsText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.xl,
  },
  activityPickerScroll: {
    height: 280,
    marginBottom: Spacing.sm,
  },
  activityPickerScrollContent: {
    paddingBottom: Spacing.md,
  },
  pickerGroup: {
    marginBottom: Spacing.md,
  },
  pickerGroupHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
    paddingLeft: Spacing.sm,
    borderLeftWidth: 3,
  },
  pickerGroupTitle: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    fontWeight: "600",
  },
  activityPickerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.background,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  activityPickerItemPressed: {
    opacity: 0.7,
  },
  activityPickerName: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  activityPickerMeta: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    flexShrink: 0,
  },
  emptyPickerContainer: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  emptyPickerText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xs,
  },
  emptyPickerHint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
  },

  // ─── Touch Action ────────────────────────────
  touchSubtext: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginBottom: Spacing.xl,
    marginTop: -Spacing.md,
  },
  quickTouchButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  quickTouchText: {
    color: "#ffffff",
    ...Typography.bodyEmphasis,
  },
  addNoteToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    marginTop: Spacing.xs,
  },
  addNoteToggleText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  noteSection: {
    marginTop: Spacing.md,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    marginBottom: Spacing.sm,
    minHeight: 80,
    textAlignVertical: "top",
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
