import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useFocusEffect } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useActiveThreadsByLifeArea } from "@/hooks/use-life-areas";
import { useOpenObjectives, openObjectivesKey } from "@/hooks/use-objectives";
import { useCreateTouchpoint, useRecentTouchpoints } from "@/hooks/use-touchpoints";
import { threadKeys } from "@/hooks/use-threads";
import { touchpointKeys } from "@/hooks/use-touchpoints";
import { useCalendarEvents } from "@/hooks/use-calendar";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { ThisWeekCard } from "@/components/ThisWeekCard";
import { WhatsNextSection } from "@/components/WhatsNextSection";
import { ActivityCircleViz, type ActivityCircleItem } from "@/components/ActivityCircleViz";
import { ChartFilterSheet } from "@/components/ChartFilterSheet";
import { CreateThreadFAB } from "@/components/CreateThreadFAB";
import { computeThreadCircles } from "@/lib/thread-activity-weights";
import { useActivityConfig } from "@/contexts/activity-config";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import {
  getChartFilterExcluded,
  setChartFilterExcluded,
} from "@/lib/chart-filter-storage";
import { getOnboardingCompleted } from "@/lib/onboarding-storage";
import { useResetDate } from "@/hooks/use-reset-date";

/**
 * Overview screen — active threads at a glance.
 *
 * Layout:
 *   - "Your Continuity" heading
 *   - Upcoming calendar events
 *   - "This Week" reflection card
 *   - "What's Next?" gentle suggestions
 *   - Activity circle visualization (life areas by recent activity)
 *   - "See All Threads" link when threads exist, or empty state when none
 *
 * Data: useActiveThreadsByLifeArea() for This Week, What's Next, viz, and the link.
 */
export default function OverviewScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { areas, allThreads, lifeAreas, isLoading, isRefetching, isError, error, refetch } =
    useActiveThreadsByLifeArea();
  const openObjectivesQuery = useOpenObjectives();
  const createTouchpoint = useCreateTouchpoint();
  const { config: vizConfig } = useActivityConfig();
  const resetDate = useResetDate();
  const recentTouchpointsQuery = useRecentTouchpoints(vizConfig.cutoffDays);
  const calendarQuery = useCalendarEvents();

  const refreshing = isRefetching || openObjectivesQuery.isRefetching || recentTouchpointsQuery.isRefetching;
  const onRefresh = useCallback(() => {
    refetch();
    openObjectivesQuery.refetch();
    recentTouchpointsQuery.refetch();
    calendarQuery.refetch();
  }, [refetch, openObjectivesQuery, recentTouchpointsQuery, calendarQuery]);

  // Invalidate key queries when the overview tab comes into focus so navigating
  // back from a thread or other screen always shows fresh data.
  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({ queryKey: openObjectivesKey });
      queryClient.invalidateQueries({ queryKey: touchpointKeys.all });
    }, [queryClient])
  );

  // Has the user completed or skipped onboarding? (null = not yet loaded from storage)
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);
  useEffect(() => {
    getOnboardingCompleted().then(setOnboardingCompleted);
  }, []);

  // First-run: redirect to onboarding only when zero threads and onboarding not yet completed
  useEffect(() => {
    if (onboardingCompleted === null) return; // wait for storage
    if (!isLoading && !isError && allThreads.length === 0 && !onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [isLoading, isError, allThreads.length, onboardingCompleted, router]);

  // Chart filter: excluded life area keys (id ?? name). Persisted; only keys for current areas are applied.
  const [excludedFromChartIds, setExcludedFromChartIds] = useState<Set<string>>(new Set());
  const [chartFilterSheetVisible, setChartFilterSheetVisible] = useState(false);
  const chartFilterHydrated = useRef(false);

  // Hydrate chart filter from storage once when areas are available; drop keys for deleted/renamed areas.
  // Set hydrated only after load completes so we don't persist [] before restore (which would clear storage on reload).
  useEffect(() => {
    if (areas.length === 0 || chartFilterHydrated.current) return;
    const currentKeys = new Set(areas.map((a) => a.id ?? a.name));
    getChartFilterExcluded().then((stored) => {
      const valid = stored.filter((key) => currentKeys.has(key));
      if (valid.length > 0) {
        setExcludedFromChartIds(new Set(valid));
      }
      chartFilterHydrated.current = true; // only then allow persist (avoids saving [] before restore)
    });
  }, [areas]);

  // Persist chart filter when it changes (add/remove/toggle)
  useEffect(() => {
    if (!chartFilterHydrated.current) return;
    setChartFilterExcluded([...excludedFromChartIds]);
  }, [excludedFromChartIds]);

  // When areas change (add/rename/delete), drop excluded keys that no longer exist
  useEffect(() => {
    if (!chartFilterHydrated.current || areas.length === 0) return;
    const currentKeys = new Set(areas.map((a) => a.id ?? a.name));
    setExcludedFromChartIds((prev) => {
      const pruned = [...prev].filter((k) => currentKeys.has(k));
      return pruned.length === prev.size ? prev : new Set(pruned);
    });
  }, [areas]);

  const handleChartFilterToggle = useCallback((areaKey: string, included: boolean) => {
    setExcludedFromChartIds((prev) => {
      const next = new Set(prev);
      if (included) {
        next.delete(areaKey);
      } else {
        next.add(areaKey);
      }
      return next;
    });
  }, []);

  const includedAreas = useMemo(
    () => areas.filter((a) => !excludedFromChartIds.has(a.id ?? a.name) && a.threadCount > 0),
    [areas, excludedFromChartIds]
  );

  const lifeAreaVizItems: ActivityCircleItem[] = useMemo(() => {
    if (includedAreas.length === 0) return [];
    const allTouchpoints =
      recentTouchpointsQuery.data?.data?.map((tp) => ({
        threadId: tp.threadId,
        timestamp: tp.timestamp,
      })) ?? [];
    const threadInputs = includedAreas.map((area) => {
      const threadIds = new Set(area.threads.map((t) => t.id));
      const areaTouchpoints = allTouchpoints
        .filter((tp) => threadIds.has(tp.threadId) && (!resetDate || tp.timestamp >= resetDate))
        .map((tp) => new Date(tp.timestamp));
      return { id: area.id ?? area.name, touchpoints: areaTouchpoints };
    });
    const circles = computeThreadCircles(threadInputs, new Date(), vizConfig);
    return circles.map((c, i) => ({
      ...c,
      name: includedAreas[i].name,
      color: includedAreas[i].color,
    }));
  }, [includedAreas, recentTouchpointsQuery.data?.data, vizConfig, resetDate]);

  if (isLoading) {
    return (
      <View style={styles.screenContainer}>
        <LoadingView message="Loading your threads…" />
        <CreateThreadFAB />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.screenContainer}>
        <ErrorView
          message={error?.message ?? "Couldn't load threads"}
          onRetry={() => refetch()}
        />
        <CreateThreadFAB />
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {createTouchpoint.error ? (
            <MutationErrorBanner
              message={createTouchpoint.error.message}
              onDismiss={() => createTouchpoint.reset()}
            />
          ) : null}

          <Text style={styles.heading}>Your Continuity</Text>
          <Text style={styles.subtext}>Active threads at a glance</Text>

          <UpcomingEvents
            events={calendarQuery.data?.data ?? []}
            connected={calendarQuery.data?.connected ?? false}
            isLoading={calendarQuery.isLoading}
          />

          <ThisWeekCard threads={allThreads} lifeAreas={lifeAreas} />

          <WhatsNextSection threads={allThreads} lifeAreas={lifeAreas} resetDate={resetDate} />

          <ActivityCircleViz
            items={lifeAreaVizItems}
            maxConfigRadius={vizConfig.maxRadius}
            onSelect={(id) => router.push(`/life-area/${id}`)}
            onFilterPress={() => setChartFilterSheetVisible(true)}
            filterActive={excludedFromChartIds.size > 0}
            subtitle="Your continuity at a glance"
          />
          {openObjectivesQuery.data?.data && openObjectivesQuery.data.data.length > 0 ? (
            <Pressable
              style={styles.objectivesLink}
              onPress={() => router.push("/objectives")}
              accessibilityRole="link"
              accessibilityLabel={`${openObjectivesQuery.data.data.length} open objectives`}
            >
              <Text style={styles.objectivesLinkText}>
                {openObjectivesQuery.data.data.length} open objective
                {openObjectivesQuery.data.data.length === 1 ? "" : "s"}
              </Text>
              <FontAwesome
                name="chevron-right"
                size={12}
                color={Colors.light.tint}
              />
            </Pressable>
          ) : null}
          <ChartFilterSheet
            visible={chartFilterSheetVisible}
            onClose={() => setChartFilterSheetVisible(false)}
            areas={areas}
            excludedIds={excludedFromChartIds}
            onToggle={handleChartFilterToggle}
          />

          {allThreads.length === 0 ? (
            <View style={styles.section}>
              <EmptyView
                title="Welcome to your continuity space"
                hint="Tap + to start something new"
              />
            </View>
          ) : (
            <Pressable
              style={styles.allThreadsLink}
              onPress={() => router.push("/all-threads")}
              accessibilityRole="link"
              accessibilityLabel="See all threads"
            >
              <Text style={styles.allThreadsText}>See All Threads</Text>
              <FontAwesome
                name="chevron-right"
                size={12}
                color={Colors.light.tint}
              />
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CreateThreadFAB />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
  },
  heading: {
    ...Typography.title,
    color: Colors.light.text,
    marginBottom: Spacing.xs,
  },
  subtext: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sectionGap,
  },
  section: {
    marginBottom: Spacing.sectionGap,
  },

  // ─── Objectives link ─────────────────────────
  objectivesLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  objectivesLinkText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
  // ─── All Threads Link ─────────────────────────
  allThreadsLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  allThreadsText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
});
