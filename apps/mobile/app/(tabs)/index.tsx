import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useActiveThreadsByLifeArea } from "@/hooks/use-life-areas";
import { useCreateTouchpoint, useRecentTouchpoints } from "@/hooks/use-touchpoints";
import { useCalendarEvents } from "@/hooks/use-calendar";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { ThisWeekCard } from "@/components/ThisWeekCard";
import { WhatsNextSection } from "@/components/WhatsNextSection";
import { LifeAreaSection } from "@/components/LifeAreaSection";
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

/**
 * Overview screen — active threads grouped by life area.
 *
 * Layout:
 *   - "Your Continuity" heading
 *   - Upcoming calendar events
 *   - "This Week" reflection card
 *   - "What's Next?" gentle suggestions
 *   - Life area sections (collapsible, colored headers)
 *   - "See All Threads" link
 *
 * Data: useActiveThreadsByLifeArea() groups active threads by category.
 * Each area section contains thread cards with quick-touch prompts for gently inactive ones.
 */
export default function OverviewScreen() {
  const router = useRouter();
  const { areas, allThreads, lifeAreas, isLoading, isError, error, refetch } =
    useActiveThreadsByLifeArea();
  const createTouchpoint = useCreateTouchpoint();
  const { config: vizConfig } = useActivityConfig();
  const recentTouchpointsQuery = useRecentTouchpoints(vizConfig.cutoffDays);
  const calendarQuery = useCalendarEvents();

  // Session-level expand tracking — not persisted across app restarts
  // Default: all areas collapsed (user taps to expand)
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());

  // Session-level dismiss tracking for quiet-thread prompts
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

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

  const handleToggleArea = useCallback((areaName: string) => {
    setExpandedAreas((prev) => {
      const next = new Set(prev);
      if (next.has(areaName)) {
        next.delete(areaName);
      } else {
        next.add(areaName);
      }
      return next;
    });
  }, []);

  const handleQuickTouchFromPrompt = useCallback(
    (threadId: string, note: string | undefined) => {
      createTouchpoint.mutate({
        threadId,
        timestamp: new Date().toISOString(),
        note,
        source: "mva",
      });
    },
    [createTouchpoint]
  );

  const handleDismiss = useCallback((threadId: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(threadId);
      return next;
    });
  }, []);

  const handleNavigateToLifeArea = useCallback(
    (lifeAreaId: string) => {
      router.push(`/life-area/${lifeAreaId}`);
    },
    [router]
  );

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
    () => areas.filter((a) => !excludedFromChartIds.has(a.id ?? a.name)),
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
        .filter((tp) => threadIds.has(tp.threadId))
        .map((tp) => new Date(tp.timestamp));
      return { id: area.id ?? area.name, touchpoints: areaTouchpoints };
    });
    const circles = computeThreadCircles(threadInputs, new Date(), vizConfig);
    return circles.map((c, i) => ({
      ...c,
      name: includedAreas[i].name,
      color: includedAreas[i].color,
    }));
  }, [includedAreas, recentTouchpointsQuery.data?.data, vizConfig]);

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

          <WhatsNextSection threads={allThreads} lifeAreas={lifeAreas} />

          <ActivityCircleViz
            items={lifeAreaVizItems}
            maxConfigRadius={vizConfig.maxRadius}
            onSelect={(id) => router.push(`/life-area/${id}`)}
            onFilterPress={() => setChartFilterSheetVisible(true)}
            filterActive={excludedFromChartIds.size > 0}
            subtitle="Your continuity at a glance"
          />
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
            <>
              {areas.map((area) => (
                <LifeAreaSection
                  key={area.id ?? area.name}
                  area={area}
                  expanded={expandedAreas.has(area.id ?? area.name)}
                  onToggle={() => handleToggleArea(area.id ?? area.name)}
                  onNavigate={handleNavigateToLifeArea}
                  onQuickTouch={handleQuickTouchFromPrompt}
                  onDismiss={handleDismiss}
                  dismissedIds={dismissedIds}
                  isMutating={createTouchpoint.isPending}
                />
              ))}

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
            </>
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
