import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";

import Colors from "@/constants/Colors";
import { useActivityDetail } from "@/hooks/use-activity-detail";
import { useCreateObjective, useUpdateObjective } from "@/hooks/use-objectives";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { LoadingView, ErrorView } from "@/components/StateViews";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { EditActivitySection } from "@/components/EditActivitySection";
import { ActivityTransitions } from "@/components/ActivityTransitions";
import { ObjectiveList } from "@/components/ObjectiveList";
import { TouchpointTimeline } from "@/components/TouchpointTimeline";
import { AddTouchpointForm } from "@/components/AddTouchpointForm";
import type { ObjectiveStatus } from "@/lib/api/types";

/**
 * Activity Detail screen — full view of a single activity.
 *
 * Sections:
 *  - Header: name, state badge, last touched, category
 *  - Objectives: full list with add/complete/archive interactions (P3-T02)
 *  - Touchpoint timeline (P3-T03)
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

  // Collect mutation errors for inline feedback
  const mutationError =
    createObjective.error ?? updateObjective.error ?? createTouchpoint.error ?? null;
  const retryLastMutation = () => {
    if (createObjective.error) createObjective.reset();
    if (updateObjective.error) updateObjective.reset();
    if (createTouchpoint.error) createTouchpoint.reset();
  };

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

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.heading}>{activity.name}</Text>
          <View style={[styles.badge, isOverdue && styles.badgeOverdue]}>
            <Text style={styles.badgeText}>{stateLabel}</Text>
          </View>
        </View>
        {activity.category ? (
          <Text style={styles.meta}>{activity.category}</Text>
        ) : null}
        <Text style={styles.meta}>
          {daysSinceLastTouch !== undefined
            ? daysSinceLastTouch === 0
              ? "Touched today"
              : `Last touched ${daysSinceLastTouch}d ago`
            : "No touchpoints yet"}
        </Text>

        {/* Edit settings — accessible but secondary */}
        <EditActivitySection activity={activity} />

        {/* Objectives — full interactive list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Objectives{objectiveSummary.total > 0 ? ` (${objectiveSummary.total})` : ""}
          </Text>
          <ObjectiveList
            objectives={objectives}
            onTransition={handleObjectiveTransition}
            onAdd={handleAddObjective}
            isMutating={isMutating}
          />
        </View>

        {/* Touchpoint timeline + quick add */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Touchpoint History{touchpoints.length > 0 ? ` (${touchpoints.length})` : ""}
          </Text>
          <AddTouchpointForm
            onAdd={handleAddTouchpoint}
            disabled={isTouchpointMutating}
          />
          <TouchpointTimeline touchpoints={touchpoints} />
        </View>

        {/* State transitions — contextual actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <ActivityTransitions activity={activity} />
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
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.light.text,
    flexShrink: 1,
  },
  badge: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 12,
  },
  badgeOverdue: {
    backgroundColor: Colors.light.warning,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  meta: {
    fontSize: 13,
    color: Colors.light.textMuted,
    marginBottom: 4,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.light.text,
    marginBottom: 12,
  },
});
