import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useCallback, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useActiveActivitiesByLifeArea } from "@/hooks/use-life-areas";
import { useCreateTouchpoint } from "@/hooks/use-touchpoints";
import { useCalendarEvents } from "@/hooks/use-calendar";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { UpcomingEvents } from "@/components/UpcomingEvents";
import { ThisWeekCard } from "@/components/ThisWeekCard";
import { WhatsNextSection } from "@/components/WhatsNextSection";
import { LifeAreaSection } from "@/components/LifeAreaSection";
import { LifeAreaVisualization } from "@/components/LifeAreaVisualization";
import { CreateActivityFAB } from "@/components/CreateActivityFAB";
import { lifeAreaGroupsToWeights } from "@/lib/weight-from-life-areas";
import { packCircles } from "@/lib/circle-packing";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";

/**
 * Overview screen — active activities grouped by life area.
 *
 * Layout:
 *   - "Your Continuity" heading
 *   - Upcoming calendar events
 *   - "This Week" reflection card
 *   - "What's Next?" gentle suggestions
 *   - Life area sections (collapsible, colored headers)
 *   - "See All Activities" link
 *
 * Data: useActiveActivitiesByLifeArea() groups active activities by category.
 * Each area section contains activity cards with quick-touch prompts for gently inactive ones.
 */
export default function OverviewScreen() {
  const router = useRouter();
  const { areas, allActivities, lifeAreas, isLoading, isError, error, refetch } =
    useActiveActivitiesByLifeArea();
  const createTouchpoint = useCreateTouchpoint();
  const calendarQuery = useCalendarEvents();

  // Session-level expand tracking — not persisted across app restarts
  // Default: all areas collapsed (user taps to expand)
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());

  // Session-level dismiss tracking for quiet-activity prompts
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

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

  const handleNavigateToLifeArea = useCallback(
    (lifeAreaId: string) => {
      router.push(`/life-area/${lifeAreaId}`);
    },
    [router]
  );

  const lifeAreaVizItems = useMemo(() => {
    if (areas.length === 0) return [];
    const weights = lifeAreaGroupsToWeights(areas);
    const minR = 0.15;
    const maxR = 0.85;
    const minW = 0.9;
    const maxW = 8;
    const radii = weights.map((w) => {
      const clamped = Math.max(minW, Math.min(maxW, w.weight));
      return minR + ((clamped - minW) / (maxW - minW)) * (maxR - minR);
    });
    const packed = packCircles(radii, {
      maxRadius: 1.5,
      padding: 0.01,
      repulsionIterations: 12,
    });
    // Gentle radius inflation: circles just kiss/slightly overlap
    const overlapFactor = .99;
    return weights.map((w, i) => ({
      id: w.id,
      name: w.name,
      color: w.color,
      x: packed[i].x,
      y: packed[i].y,
      r: packed[i].r * overlapFactor,
    }));
  }, [areas]);

  if (isLoading) {
    return (
      <View style={styles.screenContainer}>
        <LoadingView message="Loading your threads…" />
        <CreateActivityFAB />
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
        <CreateActivityFAB />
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
        {/* MVA mutation error feedback */}
        {createTouchpoint.error ? (
          <MutationErrorBanner
            message={createTouchpoint.error.message}
            onDismiss={() => createTouchpoint.reset()}
          />
        ) : null}

        <Text style={styles.heading}>Your Continuity</Text>
        <Text style={styles.subtext}>Active threads at a glance</Text>

        {/* Upcoming calendar events — degrades gracefully */}
        <UpcomingEvents
          events={calendarQuery.data?.data ?? []}
          connected={calendarQuery.data?.connected ?? false}
          isLoading={calendarQuery.isLoading}
        />

        {/* "This Week" reflection card — always visible, contextual */}
        <ThisWeekCard activities={allActivities} lifeAreas={lifeAreas} />

        {/* "What's Next?" gentle suggestions for untouched activities */}
        <WhatsNextSection activities={allActivities} lifeAreas={lifeAreas} />

        {/* "Where you've been lately" — life area visualization */}
        <LifeAreaVisualization
          items={lifeAreaVizItems}
          onSelect={(id) => {
            if (id != null) router.push(`/life-area/${id}`);
          }}
        />

        {/* Welcome state for first-time users with no activities */}
        {allActivities.length === 0 ? (
          <View style={styles.section}>
            <EmptyView
              title="Welcome to your continuity space"
              hint="Tap + to start something new"
            />
          </View>
        ) : (
          <>
            {/* Life area sections */}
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

            {/* "See All Threads" link */}
            <Pressable
              style={styles.allActivitiesLink}
              onPress={() => router.push("/all-threads")}
              accessibilityRole="link"
              accessibilityLabel="See all threads"
            >
              <Text style={styles.allActivitiesText}>See All Threads</Text>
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

      <CreateActivityFAB />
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

  // ─── All Activities Link ─────────────────────────
  allActivitiesLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  allActivitiesText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
});
