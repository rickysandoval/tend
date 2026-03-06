import { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, Stack, useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { resolveLifeAreaColor } from "@/lib/life-areas";
import { useLifeAreas } from "@/hooks/use-life-areas";
import { useThreadDetail } from "@/hooks/use-thread-detail";
import { useFitbitStatus, useFitbitSync } from "@/hooks/use-fitbit";
import {
  useCreateObjective,
  useUpdateObjective,
  useDeleteObjective,
  objectiveKeys,
} from "@/hooks/use-objectives";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateTouchpoint, useUpdateTouchpoint, useDeleteTouchpoint } from "@/hooks/use-touchpoints";
import { LoadingView, ErrorView } from "@/components/StateViews";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { EditThreadSheet } from "@/components/EditThreadSheet";
import { EditTouchpointSheet } from "@/components/EditTouchpointSheet";
import { ArchivedObjectivesSheet } from "@/components/ArchivedObjectivesSheet";
import { FocusList } from "@/components/FocusList";
import { TouchpointTimeline } from "@/components/TouchpointTimeline";
import type { ThreadState, ObjectiveStatus, Touchpoint, Objective } from "@/lib/api/types";
import {
  getFirstRunThreadHintDismissed,
  setFirstRunThreadHintDismissed,
  getFirstTouchRecorded,
  setFirstTouchRecorded,
  setFirstRunTourDismissed,
} from "@/lib/onboarding-storage";

const STATE_BADGE_COLORS: Record<ThreadState, string> = {
  active: Colors.light.statusActive,
  idea: Colors.light.statusIdea,
  completed: Colors.light.statusCompleted,
  archived: Colors.light.statusArchived,
};

/**
 * Thread Detail screen — 3-layer visual hierarchy + header admin menu.
 *
 * Layers:
 *   1. HERO — Thread name, life area color, state badge, last touched
 *   2. PRIMARY — Quick Touch + Note (most prominent interactive element)
 *   3. DEPTH — Objectives & Touchpoint timeline (softer, explorable)
 *
 * Admin actions (settings, transitions, delete) are accessible via the "⋯"
 * button in the header, which opens a bottom sheet.
 */
export default function ThreadDetailScreen() {
  const { id, firstRun } = useLocalSearchParams<{ id: string; firstRun?: string }>();
  const threadId = id ?? "";
  const vm = useThreadDetail(threadId);
  const router = useRouter();
  const showFirstRunOverlay = firstRun === "1";

  const queryClient = useQueryClient();
  const createObjective = useCreateObjective();
  const updateObjective = useUpdateObjective();
  const deleteObjectiveMutation = useDeleteObjective();
  const createTouchpoint = useCreateTouchpoint();
  const updateTouchpointMutation = useUpdateTouchpoint();
  const deleteTouchpointMutation = useDeleteTouchpoint();
  const lifeAreaQuery = useLifeAreas();
  const lifeAreas = lifeAreaQuery.data?.data ?? [];
  const fitbitStatus = useFitbitStatus();
  const fitbitSync = useFitbitSync();

  // Admin bottom sheet state
  const [showAdminSheet, setShowAdminSheet] = useState(false);
  const openAdminSheet = useCallback(() => setShowAdminSheet(true), []);
  const closeAdminSheet = useCallback(() => setShowAdminSheet(false), []);

  // Edit touchpoint sheet state; Log touch sheet uses same component with touchpoint=null
  const [editingTouchpoint, setEditingTouchpoint] = useState<Touchpoint | null>(null);
  const [logSheetVisible, setLogSheetVisible] = useState(false);

  // First-run thread hint (P24-T02): show once until dismissed or first touch recorded
  const [threadHintDismissed, setThreadHintDismissed] = useState<boolean | null>(null);
  const [firstTouchRecorded, setFirstTouchRecordedState] = useState<boolean>(false);
  useEffect(() => {
    Promise.all([getFirstRunThreadHintDismissed(), getFirstTouchRecorded()]).then(
      ([dismissed, recorded]) => {
        setThreadHintDismissed(dismissed);
        setFirstTouchRecordedState(recorded);
      }
    );
  }, []);
  const handleDismissThreadHint = useCallback(() => {
    setFirstRunThreadHintDismissed();
    setThreadHintDismissed(true);
  }, []);

  // Objectives: add form hidden by default; archived sheet
  const [showObjectiveAddForm, setShowObjectiveAddForm] = useState(false);
  const [showArchivedSheet, setShowArchivedSheet] = useState(false);

  const handleTouchpointLongPress = useCallback((tp: Touchpoint) => {
    setEditingTouchpoint(tp);
  }, []);

  const handleTouchpointSave = useCallback(
    (body: { timestamp?: string; note?: string }) => {
      if (!editingTouchpoint) return;
      updateTouchpointMutation.mutate(
        { id: editingTouchpoint.id, threadId, body },
        {
          onSuccess: () => {
            setEditingTouchpoint(null);
          },
        }
      );
    },
    [editingTouchpoint, threadId, updateTouchpointMutation]
  );

  const handleTouchpointDelete = useCallback(
    (touchpointId: string) => {
      deleteTouchpointMutation.mutate(
        { id: touchpointId, threadId },
        { onSuccess: () => setEditingTouchpoint(null) }
      );
    },
    [threadId, deleteTouchpointMutation]
  );

  const isMutating =
    createObjective.isPending ||
    updateObjective.isPending ||
    deleteObjectiveMutation.isPending;
  const isTouchpointMutating = createTouchpoint.isPending || deleteTouchpointMutation.isPending;

  const handleObjectiveTransition = (objectiveId: string, toStatus: ObjectiveStatus) => {
    updateObjective.mutate({
      id: objectiveId,
      threadId,
      body: { status: toStatus },
    });
  };

  const handleAddObjective = (label: string) => {
    const open = vm.objectives?.open ?? [];
    const nextSortOrder =
      open.length === 0
        ? 0
        : Math.max(0, ...open.map((o) => o.sortOrder ?? -1)) + 1;
    createObjective.mutate(
      {
        threadId,
        label,
        sortOrder: nextSortOrder,
      },
      { onSuccess: () => setShowObjectiveAddForm(false) }
    );
  };

  const handleUpdateObjectiveTarget = useCallback(
    (objectiveId: string, newTarget: string) => {
      updateObjective.mutate({
        id: objectiveId,
        threadId,
        body: { target: newTarget.trim() || "" },
      });
    },
    [threadId, updateObjective]
  );

  const handleReorderObjectives = useCallback(
    (newOrder: Objective[]) => {
      const { objectives } = vm;
      const completed = objectives.completed;
      const archived = objectives.archived;
      const reorderedWithSort = newOrder.map((o, i) => ({ ...o, sortOrder: i }));
      const newRawData = [...reorderedWithSort, ...completed, ...archived];

      queryClient.setQueryData(objectiveKeys.listByThread(threadId), {
        data: newRawData,
      });

      newOrder.forEach((obj, index) => {
        const current = obj.sortOrder ?? -1;
        if (current !== index) {
          updateObjective.mutate({
            id: obj.id,
            threadId,
            body: { sortOrder: index },
          });
        }
      });
    },
    [threadId, queryClient, updateObjective, vm.objectives]
  );

  const handleUpdateObjectiveLabel = useCallback(
    (objectiveId: string, label: string) => {
      updateObjective.mutate({ id: objectiveId, threadId, body: { label } });
    },
    [threadId, updateObjective]
  );

  const handleArchiveObjective = useCallback(
    (objective: Objective) => {
      updateObjective.mutate({
        id: objective.id,
        threadId,
        body: { status: "archived" },
      });
    },
    [threadId, updateObjective]
  );

  const handleDeleteObjective = useCallback(
    (objective: Objective) => {
      const msg =
        "Delete this objective? This can't be undone.";
      if (Platform.OS === "web") {
        if (confirm(msg)) {
          deleteObjectiveMutation.mutate({ id: objective.id, threadId });
        }
        return;
      }
      Alert.alert("Delete objective?", msg, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteObjectiveMutation.mutate({ id: objective.id, threadId }),
        },
      ]);
    },
    [threadId, deleteObjectiveMutation]
  );

  const handleBatchArchiveCompleted = useCallback(() => {
    const { objectives } = vm;
    objectives.completed.forEach((obj) => {
      updateObjective.mutate({
        id: obj.id,
        threadId,
        body: { status: "archived" },
      });
    });
  }, [threadId, updateObjective, vm.objectives]);

  const handleOpenArchived = useCallback(() => {
    setShowArchivedSheet(true);
  }, []);

  const handleFirstRunComplete = useCallback(() => {
    setFirstTouchRecorded();
    setFirstTouchRecordedState(true);
    setFirstRunTourDismissed();
    router.replace("/(tabs)");
  }, [router]);

  const handleFirstRunSkip = useCallback(async () => {
    await setFirstRunThreadHintDismissed();
    await setFirstRunTourDismissed();
    router.replace("/(tabs)");
  }, [router]);

  const handleQuickTouch = useCallback(() => {
    createTouchpoint.mutate(
      {
        threadId,
        timestamp: new Date().toISOString(),
        source: "mva",
      },
      {
        onSuccess: () => {
          setFirstTouchRecorded();
          setFirstTouchRecordedState(true);
          if (showFirstRunOverlay) handleFirstRunComplete();
        },
      }
    );
  }, [threadId, createTouchpoint, showFirstRunOverlay, handleFirstRunComplete]);

  const handleLogTouchCreate = useCallback(
    (payload: { timestamp: string; note?: string }) => {
      createTouchpoint.mutate(
        {
          threadId,
          timestamp: payload.timestamp,
          note: payload.note,
          source: "manual",
        },
        {
          onSuccess: () => {
            setLogSheetVisible(false);
            setFirstTouchRecorded();
            setFirstTouchRecordedState(true);
            if (showFirstRunOverlay) handleFirstRunComplete();
          },
        }
      );
    },
    [threadId, createTouchpoint, showFirstRunOverlay, handleFirstRunComplete]
  );

  if (vm.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: "Thread" }} />
        <LoadingView />
      </>
    );
  }

  if (vm.isError || !vm.thread) {
    return (
      <>
        <Stack.Screen options={{ title: "Thread" }} />
        <ErrorView message={vm.error?.message ?? "Thread not found"} />
      </>
    );
  }

  const { thread, objectives, objectiveSummary, touchpoints, daysSinceLastTouch, isOverdue, stateLabel } = vm;

  // Resolve life area metadata
  const lifeArea = thread.lifeAreaId
    ? lifeAreas.find((la) => la.id === thread.lifeAreaId)
    : undefined;
  const lifeAreaColor = lifeArea ? resolveLifeAreaColor(lifeArea) : null;
  const lifeAreaName = lifeArea?.name;

  // Collect mutation errors for inline feedback
  const mutationError =
    createObjective.error ??
    updateObjective.error ??
    deleteObjectiveMutation.error ??
    createTouchpoint.error ??
    updateTouchpointMutation.error ??
    null;
  const retryLastMutation = () => {
    if (createObjective.error) createObjective.reset();
    if (updateObjective.error) updateObjective.reset();
    if (deleteObjectiveMutation.error) deleteObjectiveMutation.reset();
    if (createTouchpoint.error) createTouchpoint.reset();
    if (updateTouchpointMutation.error) updateTouchpointMutation.reset();
  };

  const lastTouchedText =
    daysSinceLastTouch !== undefined
      ? daysSinceLastTouch === 0
        ? "Touched today"
        : `Last touched ${daysSinceLastTouch}d ago`
      : "No touch history yet";

  return (
    <>
      <Stack.Screen
        options={{
          title: thread.name,
          headerRight: () => (
            <Pressable
              onPress={openAdminSheet}
              style={styles.headerMenuButton}
              accessibilityLabel="Thread settings and actions"
              accessibilityRole="button"
              hitSlop={8}
            >
              <FontAwesome
                name="ellipsis-h"
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          ),
        }}
      />

      {/* Admin bottom sheet */}
      <EditThreadSheet
        thread={thread}
        visible={showAdminSheet}
        onClose={closeAdminSheet}
      />

      {/* Edit touchpoint / Log touch bottom sheet */}
      <EditTouchpointSheet
        touchpoint={editingTouchpoint}
        visible={editingTouchpoint !== null || logSheetVisible}
        onClose={() => {
          setEditingTouchpoint(null);
          setLogSheetVisible(false);
        }}
        threadId={threadId}
        onSave={handleTouchpointSave}
        onCreate={handleLogTouchCreate}
        onDelete={handleTouchpointDelete}
        isSaving={
          editingTouchpoint
            ? updateTouchpointMutation.isPending
            : createTouchpoint.isPending
        }
        isDeleting={deleteTouchpointMutation.isPending}
      />

      {/* Archived objectives sheet */}
      <ArchivedObjectivesSheet
        objectives={objectives.archived}
        visible={showArchivedSheet}
        onClose={() => setShowArchivedSheet(false)}
        onReopen={(id) => {
          updateObjective.mutate({ id, threadId, body: { status: "open" } });
        }}
        onEdit={() => {
          setShowArchivedSheet(false);
        }}
        onDelete={handleDeleteObjective}
        onUpdateLabel={handleUpdateObjectiveLabel}
      />

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={[
            styles.content,
            showFirstRunOverlay && styles.contentWithFirstRunOverlay,
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={vm.isRefetching} onRefresh={vm.refetch} />
          }
        >
        {/* Mutation error banner */}
        {mutationError ? (
          <MutationErrorBanner
            message={mutationError.message}
            onDismiss={retryLastMutation}
          />
        ) : null}

        {/* ════════════════════════════════════════════
            LAYER 1: HERO ZONE
            Large name, life area color, state, timing
            ════════════════════════════════════════════ */}
        <View
          style={[
            styles.heroZone,
            lifeAreaColor && { borderLeftColor: lifeAreaColor.accent },
          ]}
        >
          <Text style={styles.heroName}>{thread.name}</Text>

          <View style={styles.heroMeta}>
            {/* Life area badge */}
            {lifeAreaName ? (
              <View
                style={[
                  styles.lifeAreaBadge,
                  lifeAreaColor && { backgroundColor: lifeAreaColor.tint, borderColor: lifeAreaColor.accent },
                ]}
              >
                <Text
                  style={[
                    styles.lifeAreaBadgeText,
                    lifeAreaColor && { color: lifeAreaColor.accent },
                  ]}
                >
                  {lifeAreaName}
                </Text>
              </View>
            ) : null}

            {/* State badge */}
            <View
              style={[
                styles.stateBadge,
                {
                  backgroundColor:
                    STATE_BADGE_COLORS[thread.state ?? "active"],
                },
                isOverdue && styles.stateBadgeOverdue,
              ]}
            >
              <Text style={styles.stateBadgeText}>{stateLabel}</Text>
            </View>
          </View>

          <Text style={styles.heroTiming}>{lastTouchedText}</Text>

          {/* Fitbit connection badge — only shown when this thread is the Fitbit target */}
          {fitbitStatus.data?.connected &&
            fitbitStatus.data?.targetThreadId === thread.id && (
              <View style={styles.fitbitRow}>
                <View style={styles.fitbitBadge}>
                  <Text style={styles.fitbitBadgeText}>Fitbit connected</Text>
                </View>
                <Pressable
                  onPress={() => fitbitSync.mutate()}
                  disabled={fitbitSync.isPending}
                  style={styles.fitbitSyncButton}
                  hitSlop={8}
                >
                  <FontAwesome
                    name="refresh"
                    size={12}
                    color={
                      fitbitSync.isPending
                        ? Colors.light.textMuted
                        : Colors.light.tint
                    }
                  />
                </Pressable>
                {fitbitStatus.data?.lastSyncedAt && (
                  <Text style={styles.fitbitSyncTime}>
                    {formatRelativeSync(fitbitStatus.data.lastSyncedAt)}
                  </Text>
                )}
              </View>
            )}
        </View>

        {/* ════════════════════════════════════════════
            LAYER 2: PRIMARY ZONE
            Quick touch (one tap) + Log (opens sheet with date/time/note)
            ════════════════════════════════════════════ */}
        <View style={[styles.primaryZone, showFirstRunOverlay && styles.primaryZoneHighlight]}>
          <View style={styles.primaryActions}>
            <Pressable
              style={[styles.logBtn, isTouchpointMutating && styles.primaryBtnDisabled]}
              onPress={() => setLogSheetVisible(true)}
              disabled={isTouchpointMutating}
              accessibilityLabel="Log touch — set date, time, and note"
              accessibilityRole="button"
            >
              <Text style={styles.logBtnText}>Log</Text>
            </Pressable>
            <Pressable
              style={[styles.quickTouchBtn, isTouchpointMutating && styles.primaryBtnDisabled]}
              onPress={handleQuickTouch}
              disabled={isTouchpointMutating}
              accessibilityLabel="Quick touch — log now with no note"
              accessibilityRole="button"
            >
              <Text style={styles.quickTouchBtnText}>Quick touch</Text>
            </Pressable>
          </View>
          {!showFirstRunOverlay && threadHintDismissed === false && !firstTouchRecorded ? (
            <View style={styles.threadHint}>
              <Text style={styles.threadHintText}>
                Quick touch = right now. Log = add a note. Either one counts.
              </Text>
              <View style={styles.threadHintRow}>
                <Pressable
                  onPress={handleDismissThreadHint}
                  style={styles.threadHintGotIt}
                  accessibilityRole="button"
                  accessibilityLabel="Got it"
                >
                  <Text style={styles.threadHintGotItText}>Got it</Text>
                </Pressable>
                <Pressable
                  onPress={handleDismissThreadHint}
                  style={styles.threadHintClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss"
                >
                  <FontAwesome name="times" size={14} color={Colors.light.textSecondary} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>

        {/* ════════════════════════════════════════════
            LAYER 3: DEPTH ZONE
            Objectives & Touchpoint timeline — explorable
            ════════════════════════════════════════════ */}
        <View style={styles.depthZone}>
          {/* Objectives section — add form behind "Add" button to reduce prominence */}
          <View style={styles.depthSection}>
            <View style={styles.depthSectionTitleRow}>
              <Text style={styles.depthSectionTitle}>Current Objectives</Text>
              <Pressable
                onPress={() => setShowObjectiveAddForm((prev) => !prev)}
                style={styles.sectionAddButton}
                accessibilityRole="button"
                accessibilityLabel={showObjectiveAddForm ? "Cancel add objective" : "Add objective"}
              >
                <Text style={styles.sectionAddButtonText}>
                  {showObjectiveAddForm ? "Cancel" : "Add"}
                </Text>
              </Pressable>
            </View>
            <FocusList
              objectives={objectives}
              onTransition={handleObjectiveTransition}
              onAdd={handleAddObjective}
              onEdit={() => {}}
              onArchive={handleArchiveObjective}
              onDelete={handleDeleteObjective}
              onBatchArchiveCompleted={handleBatchArchiveCompleted}
              onOpenArchived={handleOpenArchived}
              onUpdateLabel={handleUpdateObjectiveLabel}
              onUpdateTarget={handleUpdateObjectiveTarget}
              onReorder={handleReorderObjectives}
              isMutating={isMutating}
              showAddForm={showObjectiveAddForm}
            />
          </View>

          {/* Touchpoint timeline */}
          <View style={styles.depthSection}>
            <Text style={styles.depthSectionTitle}>
              Touch history{touchpoints.length > 0 ? ` (${touchpoints.length})` : ""}
            </Text>
            <TouchpointTimeline
              touchpoints={touchpoints}
              onLongPress={handleTouchpointLongPress}
              onEdit={setEditingTouchpoint}
              dotColor={lifeAreaColor?.accent}
            />
          </View>
        </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* First-run tutorial overlay — dims screen, banner reads as walkthrough, primary zone highlighted */}
      {showFirstRunOverlay ? (
        <View style={styles.firstRunOverlay} pointerEvents="box-none">
          <View style={styles.firstRunOverlayBackdrop} pointerEvents="none" />
          <View style={styles.firstRunOverlayBanner} pointerEvents="auto">
            <Text style={styles.firstRunOverlayLabel}>Tutorial</Text>
            <Text style={styles.firstRunOverlayText}>
              Add your first touch — tap Quick touch or Log below. Then you'll see it on your homepage.
            </Text>
            <Pressable
              onPress={handleFirstRunSkip}
              style={styles.firstRunOverlaySkip}
              accessibilityRole="button"
              accessibilityLabel="Skip"
            >
              <Text style={styles.firstRunOverlaySkipText}>Skip</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );
}

function formatRelativeSync(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    paddingBottom: Spacing.screenBottomPadding,
  },
  contentWithFirstRunOverlay: {
    paddingTop: 140,
  },

  // ─── First-run overlay (tutorial on top of page) ─────
  firstRunOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  firstRunOverlayBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  firstRunOverlayBanner: {
    backgroundColor: Colors.light.surface,
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.tint,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    marginHorizontal: Spacing.screenPadding,
    marginTop: Spacing.md,
    borderRadius: Spacing.cardRadius,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  firstRunOverlayLabel: {
    ...Typography.metadata,
    color: Colors.light.tint,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  firstRunOverlayText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  firstRunOverlaySkip: {
    alignSelf: "flex-start",
    paddingVertical: Spacing.xs,
  },
  firstRunOverlaySkipText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },

  // Highlight around Log / Quick touch when first-run overlay is shown
  primaryZoneHighlight: {
    borderWidth: 2,
    borderColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },

  // ─── Hero Zone ──────────────────────────────────────
  heroZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.heroVerticalPadding,
    paddingBottom: Spacing.primaryVerticalPadding,
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.border,
  },
  heroName: {
    ...Typography.hero,
    color: Colors.light.text,
    marginBottom: Spacing.md,
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  lifeAreaBadge: {
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
  },
  lifeAreaBadgeText: {
    ...Typography.metadata,
    color: Colors.light.textSecondary,
  },
  stateBadge: {
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
  },
  stateBadgeOverdue: {
    backgroundColor: Colors.light.warning,
  },
  stateBadgeText: {
    ...Typography.metadata,
    color: "#ffffff",
    fontWeight: "600",
  },
  heroTiming: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },

  // ─── Primary Zone ──────────────────────────────────
  primaryZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical: Spacing.primaryVerticalPadding,
    backgroundColor: Colors.light.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.light.borderLight,
  },
  primaryActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  logBtn: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.cardRadius,
  },
  logBtnText: {
    color: "#fff",
    ...Typography.bodyEmphasis,
  },
  quickTouchBtn: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  quickTouchBtnText: {
    ...Typography.body,
    color: Colors.light.tint,
    fontWeight: "500",
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  threadHint: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.borderLight,
  },
  threadHintText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  threadHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  threadHintGotIt: {
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  threadHintGotItText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
    fontSize: 14,
  },
  threadHintClose: {
    padding: Spacing.xs,
  },

  // ─── Depth Zone ────────────────────────────────────
  depthZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.depthVerticalPadding,
  },
  depthSection: {
    marginBottom: Spacing.sectionGap,
  },
  depthSectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sectionHeaderGap,
  },
  depthSectionTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  sectionAddButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  sectionAddButtonText: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "600",
  },

  // ─── Header ────────────────────────────────────────
  headerMenuButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },

  // ─── Fitbit Badge ─────────────────────────────────
  fitbitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  fitbitBadge: {
    backgroundColor: Colors.light.surfaceRaised,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: 2,
  },
  fitbitBadgeText: {
    ...Typography.metadata,
    color: Colors.light.textSecondary,
  },
  fitbitSyncButton: {
    padding: 4,
  },
  fitbitSyncTime: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
});
