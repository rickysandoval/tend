/**
 * Life Area Detail screen — dashboard for a single life area.
 *
 * Shows:
 *   - Hero: area name + color accent
 *   - Summary: thread count, last touched, presence framing
 *   - Recent touchpoints: last 5 touchpoints across all threads in the area
 *   - Threads by state: Active → Ideas → Completed → Archived
 *
 * Entry points: tapping a life area header on Overview or All Threads.
 */

import { useMemo, useState, useCallback } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useLocalSearchParams, Stack, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { resolveLifeAreaColor } from "@/lib/life-areas";
import { formatLastTouched } from "@/lib/thread-helpers";
import { useLifeArea, useLifeAreas, useUpdateLifeArea } from "@/hooks/use-life-areas";
import { useThreads } from "@/hooks/use-threads";
import { useUpdateTouchpoint, useDeleteTouchpoint } from "@/hooks/use-touchpoints";
import { LifeAreaSettingsSheet } from "@/components/LifeAreaSettingsSheet";
import { EditTouchpointSheet } from "@/components/EditTouchpointSheet";
import { listTouchpoints } from "@/lib/api/touchpoints";
import { ThreadCard } from "@/components/ThreadCard";
import { ActivityCircleViz, type ActivityCircleItem } from "@/components/ActivityCircleViz";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import { computeThreadCircles } from "@/lib/thread-activity-weights";
import { useActivityConfig } from "@/contexts/activity-config";
import type { Thread, ThreadState, LifeArea, Touchpoint, TouchpointListResponse } from "@/lib/api/types";

// ─── State section config ─────────────────────────────

interface StateSection {
  state: ThreadState;
  label: string;
}

const STATE_SECTIONS: StateSection[] = [
  { state: "active", label: "Active" },
  { state: "idea", label: "Ideas" },
  { state: "completed", label: "Completed" },
  { state: "archived", label: "Archived" },
];

const STATE_BADGE_COLORS: Record<ThreadState, string> = {
  active: Colors.light.statusActive,
  idea: Colors.light.statusIdea,
  completed: Colors.light.statusCompleted,
  archived: Colors.light.statusArchived,
};

/** Time window for "Recent touchpoints" section (days). */
const RECENT_TOUCHPOINT_WINDOW_DAYS = 7;
/** Number of recent touchpoints to show initially; "Show more" reveals the rest. */
const RECENT_TOUCHPOINT_INITIAL_SHOW = 5;
const RECENT_TOUCHPOINT_FETCH_LIMIT = 300;

// ─── Screen Component ─────────────────────────────────

/** Touchpoint with its parent thread name for display. */
interface RecentTouchpoint {
  touchpoint: Touchpoint;
  threadName: string;
  threadId: string;
}

export default function LifeAreaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lifeAreaId = id ?? "";
  const router = useRouter();
  const [settingsSheetVisible, setSettingsSheetVisible] = useState(false);
  const [editingTouchpoint, setEditingTouchpoint] = useState<{
    touchpoint: Touchpoint;
    threadId: string;
  } | null>(null);

  const updateTouchpointMutation = useUpdateTouchpoint();
  const deleteTouchpointMutation = useDeleteTouchpoint();

  const { config: vizConfig } = useActivityConfig();
  const lifeAreaQuery = useLifeArea(lifeAreaId);
  const lifeAreasQuery = useLifeAreas();
  const activitiesQuery = useThreads({ lifeAreaId });
  const updateLifeArea = useUpdateLifeArea();

  const lifeArea = lifeAreaQuery.data?.data;
  const lifeAreas: LifeArea[] = lifeAreasQuery.data?.data ?? [];
  const threads: Thread[] = activitiesQuery.data?.data ?? [];

  // Build a set of thread IDs for filtering touchpoints
  const threadIds = useMemo(
    () => new Set(threads.map((t) => t.id)),
    [threads]
  );
  const threadNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of threads) {
      map.set(t.id, t.name);
    }
    return map;
  }, [threads]);

  // Fetch touchpoints from at least the viz cutoff window so the thread bubble viz has full data.
  const touchpointsQuery = useQuery<TouchpointListResponse, Error>({
    queryKey: ["touchpoints", "list", { windowDays: vizConfig.cutoffDays, limit: RECENT_TOUCHPOINT_FETCH_LIMIT }],
    queryFn: () => {
      const since = new Date();
      since.setUTCDate(since.getUTCDate() - vizConfig.cutoffDays);
      return listTouchpoints({
        since: since.toISOString(),
        limit: RECENT_TOUCHPOINT_FETCH_LIMIT,
      });
    },
    enabled: threadIds.size > 0,
  });

  // Recent touchpoints: last 7 days only, sorted newest first. Count = total in window.
  const recentTouchpointsInWindow: RecentTouchpoint[] = useMemo(() => {
    const allTouchpoints = touchpointsQuery.data?.data ?? [];
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - RECENT_TOUCHPOINT_WINDOW_DAYS);
    const cutoffIso = cutoff.toISOString();
    return allTouchpoints
      .filter((tp) => threadIds.has(tp.threadId) && tp.timestamp >= cutoffIso)
      .sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1))
      .map((tp) => ({
        touchpoint: tp,
        threadName: threadNameById.get(tp.threadId) ?? "Unknown",
        threadId: tp.threadId,
      }));
  }, [touchpointsQuery.data, threadIds, threadNameById]);

  const [showAllRecent, setShowAllRecent] = useState(false);
  const recentCount = recentTouchpointsInWindow.length;
  const recentToDisplay = showAllRecent
    ? recentTouchpointsInWindow
    : recentTouchpointsInWindow.slice(0, RECENT_TOUCHPOINT_INITIAL_SHOW);
  const hasMoreRecent = recentCount > RECENT_TOUCHPOINT_INITIAL_SHOW;

  const activeThreads = useMemo(
    () => threads.filter((t) => t.state === "active"),
    [threads]
  );

  // Resolved life area color (used for hero, badges, and stable bubble colors).
  const color = useMemo(
    () => resolveLifeAreaColor(lifeArea),
    [lifeArea]
  );

  const threadVizItems: ActivityCircleItem[] = useMemo(() => {
    if (activeThreads.length <= 1) return [];
    const activeIds = new Set(activeThreads.map((t) => t.id));
    const allTouchpoints = touchpointsQuery.data?.data ?? [];
    const threadInputs = activeThreads.map((t) => ({
      id: t.id,
      touchpoints: allTouchpoints
        .filter((tp) => tp.threadId === t.id)
        .map((tp) => new Date(tp.timestamp)),
    }));
    const circles = computeThreadCircles(threadInputs, new Date(), vizConfig);
    return circles.map((c, i) => ({
      ...c,
      name: activeThreads[i].name,
      color,
    }));
  }, [activeThreads, touchpointsQuery.data?.data, color, vizConfig]);

  // Group threads by state
  const groupedByState = useMemo(() => {
    const groups: Record<ThreadState, Thread[]> = {
      active: [],
      idea: [],
      completed: [],
      archived: [],
    };
    for (const thread of threads) {
      groups[thread.state]?.push(thread);
    }
    return groups;
  }, [threads]);

  // Summary stats
  const totalThreads = threads.length;
  const mostRecentTouch = useMemo(() => {
    let latest: string | undefined;
    for (const t of threads) {
      if (!t.lastTouchedAt) continue;
      if (!latest || t.lastTouchedAt > latest) {
        latest = t.lastTouchedAt;
      }
    }
    return latest;
  }, [threads]);

  const isLoading = lifeAreaQuery.isLoading || activitiesQuery.isLoading;
  const isError = lifeAreaQuery.isError || activitiesQuery.isError;
  const error = lifeAreaQuery.error || activitiesQuery.error;
  const refreshing = lifeAreaQuery.isRefetching || activitiesQuery.isRefetching || touchpointsQuery.isRefetching;
  const onRefresh = useCallback(() => {
    lifeAreaQuery.refetch();
    lifeAreasQuery.refetch();
    activitiesQuery.refetch();
    touchpointsQuery.refetch();
  }, [lifeAreaQuery, lifeAreasQuery, activitiesQuery, touchpointsQuery]);

  const openSettings = useCallback(() => setSettingsSheetVisible(true), []);
  const closeSettings = useCallback(() => setSettingsSheetVisible(false), []);

  const handleTouchpointLongPress = useCallback((tp: Touchpoint, threadId: string) => {
    setEditingTouchpoint({ touchpoint: tp, threadId });
  }, []);

  const handleTouchpointSave = useCallback(
    (body: { timestamp?: string; note?: string }) => {
      if (!editingTouchpoint) return;
      updateTouchpointMutation.mutate(
        { id: editingTouchpoint.touchpoint.id, threadId: editingTouchpoint.threadId, body },
        { onSuccess: () => setEditingTouchpoint(null) }
      );
    },
    [editingTouchpoint, updateTouchpointMutation]
  );

  const handleTouchpointDelete = useCallback(
    (touchpointId: string) => {
      if (!editingTouchpoint) return;
      deleteTouchpointMutation.mutate(
        { id: touchpointId, threadId: editingTouchpoint.threadId },
        { onSuccess: () => setEditingTouchpoint(null) }
      );
    },
    [editingTouchpoint, deleteTouchpointMutation]
  );

  const handleSettingsSave = useCallback(
    (name: string, color: string) => {
      if (!lifeArea) return;
      updateLifeArea.mutate({ id: lifeArea.id, body: { name, color } });
      // Sheet stays open; user closes via backdrop tap (pattern: optimistic, no Save/Cancel).
    },
    [lifeArea, updateLifeArea]
  );

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: "Life Area" }} />
        <LoadingView />
      </>
    );
  }

  if (isError || !lifeArea) {
    return (
      <>
        <Stack.Screen options={{ title: "Life Area" }} />
        <ErrorView message={error?.message ?? "Life area not found"} />
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: lifeArea.name,
          headerRight: () => (
            <Pressable onPress={openSettings} style={headerStyles.settingsBtn}>
              <FontAwesome name="ellipsis-h" size={20} color={Colors.light.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ════════════════════════════════════════════
            HERO ZONE
            Area name, color accent, summary
            ════════════════════════════════════════════ */}
        <View
          style={[
            styles.heroZone,
            { borderLeftColor: color.accent },
          ]}
        >
          <Text style={styles.heroName}>{lifeArea.name}</Text>

          <View style={styles.heroMeta}>
            <View
              style={[
                styles.colorBadge,
                { backgroundColor: color.tint, borderColor: color.accent },
              ]}
            >
              <Text style={[styles.colorBadgeText, { color: color.accent }]}>
                {totalThreads} {totalThreads === 1 ? "thread" : "threads"}
              </Text>
            </View>
          </View>

          <Text style={styles.heroTiming}>
            {mostRecentTouch
              ? `Last touched ${formatLastTouched(mostRecentTouch)}`
              : "No touch history yet"}
          </Text>
        </View>

        {/* ════════════════════════════════════════════
            RECENT TOUCHPOINTS
            Last few touchpoints across all threads in this area
            ════════════════════════════════════════════ */}
        {recentCount > 0 ? (
          <View style={styles.recentSection}>
            <Text style={styles.recentTitle}>
              Recent touchpoints ({recentCount})
            </Text>
            <Text style={styles.recentSubtitle}>
              Last {RECENT_TOUCHPOINT_WINDOW_DAYS} days
            </Text>
            <View style={styles.timeline}>
              {recentToDisplay.map(({ touchpoint: tp, threadName, threadId: aId }) => (
                <Pressable
                  key={tp.id}
                  style={styles.timelineEntry}
                  onPress={() => router.push(`/thread/${aId}`)}
                  onLongPress={() => handleTouchpointLongPress(tp, aId)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${threadName}`}
                  accessibilityHint="Long press to edit touchpoint"
                >
                  <View style={styles.dotColumn}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: color.accent },
                      ]}
                    />
                    <View style={styles.timelineLine} />
                  </View>
                  <View style={styles.entryContent}>
                    <View style={styles.entryHeader}>
                      <Text style={styles.entryThreadName} numberOfLines={1}>
                        {threadName}
                      </Text>
                      <Text style={styles.entryTimestamp}>
                        {formatLastTouched(tp.timestamp)}
                      </Text>
                    </View>
                    {tp.note ? (
                      <Text style={styles.entryNote} numberOfLines={2}>
                        {tp.note}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
            {hasMoreRecent ? (
              <Pressable
                style={styles.showMoreButton}
                onPress={() => setShowAllRecent((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={showAllRecent ? "Show less" : "Show more"}
              >
                <Text style={styles.showMoreLabel}>
                  {showAllRecent ? "Show less" : "Show more"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* ════════════════════════════════════════════
            THREAD BUBBLES (when more than one thread)
            ════════════════════════════════════════════ */}
        {threadVizItems.length > 0 ? (
          <View style={styles.vizSection}>
            <ActivityCircleViz
              items={threadVizItems}
              maxConfigRadius={vizConfig.maxRadius}
              onSelect={(threadId) => router.push(`/thread/${threadId}`)}
              subtitle={`${lifeArea.name} at a glance`}
            />
          </View>
        ) : null}

        {/* ════════════════════════════════════════════
            THREADS BY STATE
            ════════════════════════════════════════════ */}
        {totalThreads === 0 ? (
          <View style={styles.emptyContainer}>
            <EmptyView
              title="No threads in this area"
              hint="Create a thread and assign it to this life area"
            />
          </View>
        ) : (
          <View style={styles.sectionsZone}>
            {STATE_SECTIONS.map(({ state, label }) => {
              const stateThreads = groupedByState[state];
              if (stateThreads.length === 0) return null;

              return (
                <View key={state} style={styles.stateSection}>
                  <View style={styles.stateSectionHeader}>
                    <View
                      style={[
                        styles.stateChip,
                        { backgroundColor: STATE_BADGE_COLORS[state] },
                      ]}
                    >
                      <Text style={styles.stateChipText}>{label}</Text>
                      <Text style={styles.stateChipCount}>
                        {stateThreads.length}
                      </Text>
                    </View>
                  </View>

                  {stateThreads.map((thread) => (
                    <ThreadCard
                      key={thread.id}
                      thread={thread}
                      accentColor={color}
                    />
                  ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
      <LifeAreaSettingsSheet
        visible={settingsSheetVisible}
        onClose={closeSettings}
        lifeArea={lifeArea}
        allLifeAreas={lifeAreas}
        onSave={handleSettingsSave}
        isSaving={updateLifeArea.isPending}
      />
      <EditTouchpointSheet
        touchpoint={editingTouchpoint?.touchpoint ?? null}
        visible={editingTouchpoint !== null}
        onClose={() => setEditingTouchpoint(null)}
        onSave={handleTouchpointSave}
        onDelete={handleTouchpointDelete}
        isSaving={updateTouchpointMutation.isPending}
        isDeleting={deleteTouchpointMutation.isPending}
      />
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
  colorBadge: {
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
    borderWidth: 1,
  },
  colorBadgeText: {
    ...Typography.metadata,
    fontWeight: "600",
  },
  heroTiming: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },

  // ─── Recent touchpoints (timeline style) ────────────────
  recentSection: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.depthVerticalPadding,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  vizSection: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.depthVerticalPadding,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  recentTitle: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    marginBottom: Spacing.xs,
  },
  recentSubtitle: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginBottom: Spacing.sectionHeaderGap,
  },
  timeline: {
    paddingLeft: 4,
  },
  timelineEntry: {
    flexDirection: "row",
  },
  dotColumn: {
    alignItems: "center",
    width: 20,
    marginRight: 10,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.light.border,
    marginTop: 2,
  },
  entryContent: {
    flex: 1,
    paddingBottom: 16,
  },
  entryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  entryThreadName: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.light.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  entryTimestamp: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  entryNote: {
    fontSize: 14,
    color: Colors.light.text,
    marginTop: 2,
    lineHeight: 20,
  },
  showMoreButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.xs,
    alignSelf: "flex-start",
  },
  showMoreLabel: {
    ...Typography.body,
    color: Colors.light.tint,
    fontWeight: "600",
  },

  // ─── Empty ──────────────────────────────────────────
  emptyContainer: {
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.screenPadding,
  },

  // ─── Thread sections ──────────────────────────────
  sectionsZone: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.depthVerticalPadding,
  },
  stateSection: {
    marginBottom: Spacing.sectionGap,
  },
  stateSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sectionHeaderGap,
  },
  stateChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
    gap: Spacing.xs,
  },
  stateChipText: {
    ...Typography.metadata,
    color: "#ffffff",
    fontWeight: "600",
  },
  stateChipCount: {
    ...Typography.metadata,
    color: "rgba(255, 255, 255, 0.9)",
    fontWeight: "600",
  },
});

const headerStyles = StyleSheet.create({
  settingsBtn: {
    padding: Spacing.sm,
    marginRight: Spacing.xs,
  },
});
