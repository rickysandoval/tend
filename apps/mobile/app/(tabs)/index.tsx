import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useMemo, useCallback, useState } from "react";

import Colors from "@/constants/Colors";
import { useActiveActivities } from "@/hooks/use-activities";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { useCalendarEvents } from "@/hooks/use-calendar";
import { categorizeActiveActivities } from "@/lib/activity-helpers";
import { ActivityCard } from "@/components/ActivityCard";
import { MvaPromptCard } from "@/components/MvaPromptCard";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";

/**
 * Overview screen — shows active activities at a glance.
 *
 * Sections:
 *  - Recently Active (touched within gentle interval)
 *  - Gently Inactive (quiet for longer than gentle interval)
 *    → shows MVA prompts with Quick Touch / dismiss actions (P4-T01)
 *
 * Data is fetched via useActiveActivities (state=active)
 * and categorized by the pure categorizeActiveActivities helper.
 */
export default function OverviewScreen() {
  const { data, isLoading, isError, error, refetch } = useActiveActivities();
  const createTouchpoint = useCreateTouchpoint();
  const calendarQuery = useCalendarEvents();

  // Session-level dismiss tracking — not persisted across app restarts
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const activities = data?.data ?? [];

  const { recentlyActive, gentlyInactive } = useMemo(() => {
    if (activities.length === 0) {
      return { recentlyActive: [], gentlyInactive: [] };
    }
    return categorizeActiveActivities(activities);
  }, [activities]);

  // Filter out dismissed activities from MVA prompts
  const promptableInactive = useMemo(
    () => gentlyInactive.filter((a) => !dismissedIds.has(a.id)),
    [gentlyInactive, dismissedIds]
  );
  const dismissedInactive = useMemo(
    () => gentlyInactive.filter((a) => dismissedIds.has(a.id)),
    [gentlyInactive, dismissedIds]
  );

  const handleMvaTouch = useCallback(
    (activityId: string, note: string | undefined) => {
      createTouchpoint.mutate({
        activityId,
        timestamp: new Date().toISOString(),
        note,
        source: "mva",
      });
    },
    [createTouchpoint]
  );

  const handleDismiss = useCallback((activityId: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(activityId);
      return next;
    });
  }, []);

  if (isLoading) {
    return <LoadingView message="Loading your activities…" />;
  }

  if (isError) {
    return (
      <ErrorView
        message={error?.message ?? "Couldn't load activities"}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* MVA mutation error feedback */}
      {createTouchpoint.error ? (
        <MutationErrorBanner
          message={createTouchpoint.error.message}
          onDismiss={() => createTouchpoint.reset()}
        />
      ) : null}

      <Text style={styles.heading}>Your Continuity</Text>
      <Text style={styles.subtext}>Active activities at a glance</Text>

      {/* Upcoming calendar events — degrades gracefully */}
      <UpcomingEvents
        events={calendarQuery.data?.data ?? []}
        connected={calendarQuery.data?.connected ?? false}
        isLoading={calendarQuery.isLoading}
      />

      {/* Welcome state for first-time users with no activities */}
      {activities.length === 0 ? (
        <View style={styles.section}>
          <EmptyView
            title="Welcome to your continuity space"
            hint="Add an activity from the Shelf tab to get started — there's no rush"
          />
        </View>
      ) : (
        <>
          {/* Recently Active section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recently Active</Text>
            {recentlyActive.length > 0 ? (
              recentlyActive.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} />
              ))
            ) : (
              <EmptyView
                title="All quiet here"
                hint="Touch an activity to see it show up"
              />
            )}
          </View>
        </>
      )}

      {/* Ready to Reconnect section */}
      {gentlyInactive.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ready to Reconnect</Text>

          {/* MVA prompt cards for non-dismissed activities */}
          {promptableInactive.map((activity) => (
            <MvaPromptCard
              key={activity.id}
              activity={activity}
              onQuickTouch={handleMvaTouch}
              onDismiss={handleDismiss}
              isMutating={createTouchpoint.isPending}
            />
          ))}

          {/* Dismissed activities show as regular cards */}
          {dismissedInactive.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </View>
      ) : null}
    </ScrollView>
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
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.light.text,
    marginBottom: 4,
  },
  subtext: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginBottom: 28,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.light.text,
    marginBottom: 12,
  },
});
