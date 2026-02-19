/**
 * Life Area Detail screen — dashboard for a single life area.
 *
 * Shows:
 *   - Hero: area name + color accent
 *   - Summary: activity count, last touched, presence framing
 *   - Recent Activity: last 5 touchpoints across all activities in the area
 *   - Activities by state: Active → Ideas → Completed → Archived
 *
 * Entry points: tapping a life area header on Overview or All Activities.
 */

import { useMemo, useState, useCallback } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { useLocalSearchParams, Stack, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { resolveLifeAreaColor } from "@/lib/life-areas";
import { formatLastTouched } from "@/lib/activity-helpers";
import { useLifeArea, useLifeAreas, useUpdateLifeArea } from "@/hooks/use-life-areas";
import { useActivities } from "@/hooks/use-activities";
import { LifeAreaSettingsSheet } from "@/components/LifeAreaSettingsSheet";
import { listTouchpoints } from "@/lib/api/touchpoints";
import { ActivityCard } from "@/components/ActivityCard";
import { LifeAreaVisualization } from "@/components/LifeAreaVisualization";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import { activitiesToWeights, TOUCHPOINT_WEIGHT_WINDOW_DAYS } from "@/lib/weight-from-life-areas";
import { packCircles } from "@/lib/circle-packing";
import type { Activity, ActivityState, LifeArea, Touchpoint, TouchpointListResponse } from "@/lib/api/types";

// ─── State section config ─────────────────────────────

interface StateSection {
  state: ActivityState;
  label: string;
}

const STATE_SECTIONS: StateSection[] = [
  { state: "active", label: "Active" },
  { state: "idea", label: "Ideas" },
  { state: "completed", label: "Completed" },
  { state: "archived", label: "Archived" },
];

const STATE_BADGE_COLORS: Record<ActivityState, string> = {
  active: Colors.light.statusActive,
  idea: Colors.light.statusIdea,
  completed: Colors.light.statusCompleted,
  archived: Colors.light.statusArchived,
};

/** Number of recent touchpoints to show in the summary. */
const RECENT_TOUCHPOINT_COUNT = 5;
/** Fetch touchpoints from the last N days so we have enough to filter by life area (API default limit is 20). */
const RECENT_TOUCHPOINT_WINDOW_DAYS = 30;
const RECENT_TOUCHPOINT_FETCH_LIMIT = 300;

// ─── Screen Component ─────────────────────────────────

/** Touchpoint with its parent activity name for display. */
interface RecentTouchpoint {
  touchpoint: Touchpoint;
  activityName: string;
  activityId: string;
}

export default function LifeAreaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lifeAreaId = id ?? "";
  const router = useRouter();
  const [settingsSheetVisible, setSettingsSheetVisible] = useState(false);

  const lifeAreaQuery = useLifeArea(lifeAreaId);
  const lifeAreasQuery = useLifeAreas();
  const activitiesQuery = useActivities({ lifeAreaId });
  const updateLifeArea = useUpdateLifeArea();

  const lifeArea = lifeAreaQuery.data?.data;
  const lifeAreas: LifeArea[] = lifeAreasQuery.data?.data ?? [];
  const activities: Activity[] = activitiesQuery.data?.data ?? [];

  // Build a set of activity IDs for filtering touchpoints
  const activityIds = useMemo(
    () => new Set(activities.map((a) => a.id)),
    [activities]
  );
  const activityNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of activities) {
      map.set(a.id, a.name);
    }
    return map;
  }, [activities]);

  // Fetch recent user touchpoints (time window + higher limit), then filter to this area's activities.
  // Without this we'd use API default limit 20 and could miss touchpoints for this life area.
  const touchpointsQuery = useQuery<TouchpointListResponse, Error>({
    queryKey: ["touchpoints", "list", { windowDays: RECENT_TOUCHPOINT_WINDOW_DAYS, limit: RECENT_TOUCHPOINT_FETCH_LIMIT }],
    queryFn: () => {
      const since = new Date();
      since.setUTCDate(since.getUTCDate() - RECENT_TOUCHPOINT_WINDOW_DAYS);
      return listTouchpoints({
        since: since.toISOString(),
        limit: RECENT_TOUCHPOINT_FETCH_LIMIT,
      });
    },
    enabled: activityIds.size > 0,
  });

  const recentTouchpoints: RecentTouchpoint[] = useMemo(() => {
    const allTouchpoints = touchpointsQuery.data?.data ?? [];
    return allTouchpoints
      .filter((tp) => activityIds.has(tp.activityId))
      .sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1))
      .slice(0, RECENT_TOUCHPOINT_COUNT)
      .map((tp) => ({
        touchpoint: tp,
        activityName: activityNameById.get(tp.activityId) ?? "Unknown",
        activityId: tp.activityId,
      }));
  }, [touchpointsQuery.data, activityIds, activityNameById]);

  const activeActivities = useMemo(
    () => activities.filter((a) => a.state === "active"),
    [activities]
  );

  // Resolved life area color (used for hero, badges, and stable bubble colors).
  const color = useMemo(
    () => resolveLifeAreaColor(lifeArea),
    [lifeArea]
  );

  // Activity-level bubble viz: circles = active activities in this area. Stable color: all bubbles
  // use the life area's resolved color so adding/removing threads does not reshuffle colors.
  const activityVizItems = useMemo(() => {
    if (activeActivities.length <= 1) return [];
    const activeIds = new Set(activeActivities.map((a) => a.id));
    const allTouchpoints = touchpointsQuery.data?.data ?? [];
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - TOUCHPOINT_WEIGHT_WINDOW_DAYS);
    const cutoffIso = cutoff.toISOString();
    const touchpointsForWeight = allTouchpoints
      .filter((tp) => activeIds.has(tp.activityId) && tp.timestamp >= cutoffIso)
      .map((tp) => ({ activityId: tp.activityId, timestamp: tp.timestamp }));
    const weights = activitiesToWeights(
      activeActivities.map((a) => ({ id: a.id, name: a.name })),
      { touchpoints: touchpointsForWeight }
    );
    const minR = 0.15;
    const maxR = 0.65;
    const minREmpty = 0.11;
    const scaled = weights.map((w) => Math.sqrt(w.weight));
    const scaleMin = Math.min(...scaled);
    const scaleMax = Math.max(...scaled);
    const scaleRange = scaleMax - scaleMin;
    const radii = weights.map((w) => {
      if (w.weight === 0) return minREmpty;
      const s = Math.sqrt(w.weight);
      const t = scaleRange === 0 ? 0.5 : (s - scaleMin) / scaleRange;
      return minR + t * (maxR - minR);
    });
    const packed = packCircles(radii, {
      maxRadius: 1.5,
      padding: 0.01,
      repulsionIterations: 12,
    });
    const overlapFactor = 0.99;
    return weights.map((w, i) => ({
      id: w.id,
      name: w.name,
      color,
      x: packed[i].x,
      y: packed[i].y,
      r: packed[i].r * overlapFactor,
      empty: w.weight === 0,
    }));
  }, [activeActivities, touchpointsQuery.data?.data, color]);

  // Group activities by state
  const groupedByState = useMemo(() => {
    const groups: Record<ActivityState, Activity[]> = {
      active: [],
      idea: [],
      completed: [],
      archived: [],
    };
    for (const activity of activities) {
      groups[activity.state]?.push(activity);
    }
    return groups;
  }, [activities]);

  // Summary stats
  const totalActivities = activities.length;
  const mostRecentTouch = useMemo(() => {
    let latest: string | undefined;
    for (const a of activities) {
      if (!a.lastTouchedAt) continue;
      if (!latest || a.lastTouchedAt > latest) {
        latest = a.lastTouchedAt;
      }
    }
    return latest;
  }, [activities]);

  const isLoading = lifeAreaQuery.isLoading || activitiesQuery.isLoading;
  const isError = lifeAreaQuery.isError || activitiesQuery.isError;
  const error = lifeAreaQuery.error || activitiesQuery.error;

  const openSettings = useCallback(() => setSettingsSheetVisible(true), []);
  const closeSettings = useCallback(() => setSettingsSheetVisible(false), []);
  const handleSettingsSave = useCallback(
    (name: string, color: string) => {
      if (!lifeArea) return;
      updateLifeArea.mutate(
        { id: lifeArea.id, body: { name, color } },
        {
          onSuccess: () => {
            closeSettings();
          },
        }
      );
    },
    [lifeArea, updateLifeArea, closeSettings]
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
              <FontAwesome name="cog" size={20} color={Colors.light.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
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
                {totalActivities} {totalActivities === 1 ? "thread" : "threads"}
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
            RECENT ACTIVITY
            Last few touchpoints across all area activities
            ════════════════════════════════════════════ */}
        {recentTouchpoints.length > 0 ? (
          <View style={styles.recentSection}>
            <Text style={styles.recentTitle}>
              Recent Activity ({recentTouchpoints.length})
            </Text>
            <View style={styles.timeline}>
              {recentTouchpoints.map(({ touchpoint: tp, activityName, activityId: aId }) => (
                <Pressable
                  key={tp.id}
                  style={styles.timelineEntry}
                  onPress={() => router.push(`/thread/${aId}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${activityName}`}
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
                      <Text style={styles.entryActivityName} numberOfLines={1}>
                        {activityName}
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
          </View>
        ) : null}

        {/* ════════════════════════════════════════════
            ACTIVITY BUBBLES (when more than one activity)
            ════════════════════════════════════════════ */}
        {activityVizItems.length > 0 ? (
          <View style={styles.vizSection}>
            <LifeAreaVisualization
              items={activityVizItems}
              onSelect={(activityId) => {
                if (activityId) router.push(`/thread/${activityId}`);
              }}
              subtitle={`${lifeArea.name} at a glance`}
            />
          </View>
        ) : null}

        {/* ════════════════════════════════════════════
            ACTIVITIES BY STATE
            ════════════════════════════════════════════ */}
        {totalActivities === 0 ? (
          <View style={styles.emptyContainer}>
            <EmptyView
              title="No threads in this area"
              hint="Create a thread and assign it to this life area"
            />
          </View>
        ) : (
          <View style={styles.sectionsZone}>
            {STATE_SECTIONS.map(({ state, label }) => {
              const stateActivities = groupedByState[state];
              if (stateActivities.length === 0) return null;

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
                        {stateActivities.length}
                      </Text>
                    </View>
                  </View>

                  {stateActivities.map((activity) => (
                    <ActivityCard
                      key={activity.id}
                      activity={activity}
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

  // ─── Recent Activity (timeline style) ────────────────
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
  entryActivityName: {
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

  // ─── Empty ──────────────────────────────────────────
  emptyContainer: {
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.screenPadding,
  },

  // ─── Activity Sections ──────────────────────────────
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
