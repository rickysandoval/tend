import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { getLifeAreaColor } from "@/lib/life-areas";
import { useActivityDetail } from "@/hooks/use-activity-detail";
import { useCreateObjective, useUpdateObjective } from "@/hooks/use-objectives";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { LoadingView, ErrorView } from "@/components/StateViews";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { EditActivitySection } from "@/components/EditActivitySection";
import { FocusList } from "@/components/FocusList";
import { TouchpointTimeline } from "@/components/TouchpointTimeline";
import { AddTouchpointForm } from "@/components/AddTouchpointForm";
import type { ObjectiveStatus } from "@/lib/api/types";

/**
 * Activity Detail screen — redesigned with 4-layer visual hierarchy.
 *
 * Layers:
 *   1. HERO — Activity name, life area color, state badge, last touched
 *   2. PRIMARY — Quick Touch + Note (most prominent interactive element)
 *   3. DEPTH — Objectives & Touchpoint timeline (softer, explorable)
 *   4. ADMIN — Settings & state transitions (intentional access, low visual weight)
 */
export default function ActivityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activityId = id ?? "";
  const vm = useActivityDetail(activityId);

  const createObjective = useCreateObjective();
  const updateObjective = useUpdateObjective();
  const createTouchpoint = useCreateTouchpoint();

  const isMutating = createObjective.isPending || updateObjective.isPending;
  const isTouchpointMutating = createTouchpoint.isPending;

  const handleObjectiveTransition = (objectiveId: string, toStatus: ObjectiveStatus) => {
    updateObjective.mutate({
      id: objectiveId,
      activityId,
      body: { status: toStatus },
    });
  };

  const handleAddObjective = (label: string) => {
    createObjective.mutate({
      activityId,
      label,
    });
  };

  const handleAddTouchpoint = (note: string | undefined) => {
    createTouchpoint.mutate({
      activityId,
      timestamp: new Date().toISOString(),
      note,
      source: "manual",
    });
  };

  if (vm.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: "Activity" }} />
        <LoadingView />
      </>
    );
  }

  if (vm.isError || !vm.activity) {
    return (
      <>
        <Stack.Screen options={{ title: "Activity" }} />
        <ErrorView message={vm.error?.message ?? "Activity not found"} />
      </>
    );
  }

  const { activity, objectives, objectiveSummary, touchpoints, daysSinceLastTouch, isOverdue, stateLabel } = vm;

  // Life area color from category
  const lifeAreaColor = activity.category
    ? getLifeAreaColor(activity.category)
    : null;

  // Collect mutation errors for inline feedback
  const mutationError =
    createObjective.error ?? updateObjective.error ?? createTouchpoint.error ?? null;
  const retryLastMutation = () => {
    if (createObjective.error) createObjective.reset();
    if (updateObjective.error) updateObjective.reset();
    if (createTouchpoint.error) createTouchpoint.reset();
  };

  const lastTouchedText =
    daysSinceLastTouch !== undefined
      ? daysSinceLastTouch === 0
        ? "Touched today"
        : `Last touched ${daysSinceLastTouch}d ago`
      : "No touch history yet";

  return (
    <>
      <Stack.Screen options={{ title: activity.name }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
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
          <Text style={styles.heroName}>{activity.name}</Text>

          <View style={styles.heroMeta}>
            {/* Life area badge */}
            {activity.category ? (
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
                  {activity.category}
                </Text>
              </View>
            ) : null}

            {/* State badge */}
            <View style={[styles.stateBadge, isOverdue && styles.stateBadgeOverdue]}>
              <Text style={styles.stateBadgeText}>{stateLabel}</Text>
            </View>
          </View>

          <Text style={styles.heroTiming}>{lastTouchedText}</Text>
        </View>

        {/* ════════════════════════════════════════════
            LAYER 2: PRIMARY ZONE
            Quick Touch + Note — most prominent interaction
            ════════════════════════════════════════════ */}
        <View style={styles.primaryZone}>
          <AddTouchpointForm
            onAdd={handleAddTouchpoint}
            disabled={isTouchpointMutating}
          />
        </View>

        {/* ════════════════════════════════════════════
            LAYER 3: DEPTH ZONE
            Objectives & Touchpoint timeline — explorable
            ════════════════════════════════════════════ */}
        <View style={styles.depthZone}>
          {/* Focuses section (renamed from Objectives — softer, direction-oriented) */}
          <View style={styles.depthSection}>
            <Text style={styles.depthSectionTitle}>Current Focuses</Text>
            <FocusList
              objectives={objectives}
              onTransition={handleObjectiveTransition}
              onAdd={handleAddObjective}
              isMutating={isMutating}
            />
          </View>

          {/* Touchpoint timeline */}
          <View style={styles.depthSection}>
            <Text style={styles.depthSectionTitle}>
              Touchpoint History{touchpoints.length > 0 ? ` (${touchpoints.length})` : ""}
            </Text>
            <TouchpointTimeline touchpoints={touchpoints} />
          </View>
        </View>

        {/* ════════════════════════════════════════════
            LAYER 4: ADMIN ZONE
            Settings & state transitions — intentional access
            ════════════════════════════════════════════ */}
        <View style={styles.adminZone}>
          <View style={styles.adminDivider} />
          <EditActivitySection activity={activity} />
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    paddingBottom: Spacing.screenBottomPadding,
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
    backgroundColor: Colors.light.tint,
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

  // ─── Depth Zone ────────────────────────────────────
  depthZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.depthVerticalPadding,
  },
  depthSection: {
    marginBottom: Spacing.sectionGap,
  },
  depthSectionTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    marginBottom: Spacing.sectionHeaderGap,
  },

  // ─── Admin Zone ────────────────────────────────────
  adminZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.adminVerticalPadding,
    paddingBottom: Spacing.xxl,
  },
  adminDivider: {
    height: 1,
    backgroundColor: Colors.light.borderLight,
    marginBottom: Spacing.adminVerticalPadding,
  },
});
