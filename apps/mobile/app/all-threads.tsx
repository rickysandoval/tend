/**
 * All Threads screen — shows all threads across ALL states,
 * grouped by life area, with state filter chips.
 *
 * Accessible via "See All Threads" link on the Overview screen.
 * Not a tab — a push screen with back navigation.
 *
 * Features:
 *   - State filter chips: All, Active, Ideas, Completed, Archived
 *   - Threads grouped by life area with colored headers
 *   - Each card shows name, state badge, last touched
 *   - Tapping navigates to thread detail
 */

import { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { useRouter, Stack } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useActivitiesByLifeArea } from "@/hooks/use-life-areas";
import { groupActivitiesByLifeArea } from "@/lib/life-areas";
import { formatLastTouched, formatGentleIntervalLabel } from "@/lib/activity-helpers";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import type { Activity, ActivityState } from "@/lib/api/types";

// ─── Filter Chip Definitions ─────────────────────────

type FilterValue = "all" | ActivityState;

interface FilterChip {
  label: string;
  value: FilterValue;
}

const FILTER_CHIPS: FilterChip[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Ideas", value: "idea" },
  { label: "Completed", value: "completed" },
  { label: "Archived", value: "archived" },
];

// ─── State Badge Styles ──────────────────────────────

const STATE_BADGE_COLORS: Record<ActivityState, string> = {
  active: Colors.light.statusActive,
  idea: Colors.light.statusIdea,
  completed: Colors.light.statusCompleted,
  archived: Colors.light.statusArchived,
};

const STATE_LABELS: Record<ActivityState, string> = {
  active: "Active",
  idea: "Idea",
  completed: "Completed",
  archived: "Archived",
};

// ─── Screen Component ────────────────────────────────

export default function AllThreadsScreen() {
  const router = useRouter();
  const { areas, allActivities, lifeAreas, isLoading, isError, error, refetch } =
    useActivitiesByLifeArea();

  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");

  // Filter activities, then re-group by life area
  const filteredAreas = useMemo(() => {
    const filtered =
      activeFilter === "all"
        ? allActivities
        : allActivities.filter((a) => a.state === activeFilter);

    return groupActivitiesByLifeArea(filtered, lifeAreas);
  }, [allActivities, activeFilter, lifeAreas]);

  // Count per filter for badge display
  const filterCounts = useMemo(() => {
    const counts: Record<FilterValue, number> = {
      all: allActivities.length,
      active: 0,
      idea: 0,
      completed: 0,
      archived: 0,
    };
    for (const a of allActivities) {
      counts[a.state] = (counts[a.state] || 0) + 1;
    }
    return counts;
  }, [allActivities]);

  const handleThreadPress = useCallback(
    (activityId: string) => {
      router.push(`/thread/${activityId}`);
    },
    [router]
  );

  const handleAreaPress = useCallback(
    (lifeAreaId: string) => {
      router.push(`/life-area/${lifeAreaId}`);
    },
    [router]
  );

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: "All Threads" }} />
        <LoadingView message="Loading threads…" />
      </>
    );
  }

  if (isError) {
    return (
      <>
        <Stack.Screen options={{ title: "All Threads" }} />
        <ErrorView
          message={error?.message ?? "Couldn't load threads"}
          onRetry={() => refetch()}
        />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: "All Threads" }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* ─── Filter Chips ──────────────────────────── */}
        <View style={styles.filterSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRowContent}
          >
          {FILTER_CHIPS.map((chip) => {
            const isActive = activeFilter === chip.value;
            const count = filterCounts[chip.value];
            return (
              <Pressable
                key={chip.value}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setActiveFilter(chip.value)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {chip.label}
                </Text>
                {count > 0 ? (
                  <Text
                    style={[
                      styles.filterChipCount,
                      isActive && styles.filterChipCountActive,
                    ]}
                  >
                    {count}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
          </ScrollView>
        </View>

        {/* ─── Results ───────────────────────────────── */}
        {filteredAreas.length === 0 ? (
          <View style={styles.emptyContainer}>
            <EmptyView
              title="No threads found"
              hint={
                activeFilter === "all"
                  ? "Tap + on the overview to start something new"
                  : `No ${FILTER_CHIPS.find((c) => c.value === activeFilter)?.label.toLowerCase()} threads`
              }
            />
          </View>
        ) : (
          <View style={styles.resultsContainer}>
          {filteredAreas.map((area) => (
            <View key={area.id ?? area.name} style={styles.areaSection}>
              {/* Area header with accent — tappable when area has a backend ID */}
              <Pressable
                style={styles.areaHeader}
                onPress={area.id ? () => handleAreaPress(area.id!) : undefined}
                disabled={!area.id}
                accessibilityRole={area.id ? "link" : "none"}
                accessibilityLabel={area.id ? `View ${area.name} life area` : undefined}
              >
                <View
                  style={[
                    styles.areaAccentDot,
                    { backgroundColor: area.color.accent },
                  ]}
                />
                <Text style={[styles.areaName, area.id && styles.areaNameLink]}>
                  {area.name}
                </Text>
                <Text style={styles.areaCount}>
                  {area.activityCount}
                </Text>
                {area.id ? (
                  <FontAwesome
                    name="chevron-right"
                    size={10}
                    color={Colors.light.textMuted}
                    style={styles.areaChevron}
                  />
                ) : null}
              </Pressable>

              {/* Thread cards (wrapped to match Overview cardList padding) */}
              <View style={styles.areaCardList}>
                {area.activities.map((activity) => (
                  <Pressable
                    key={activity.id}
                    style={({ pressed }) => [
                      styles.activityCard,
                      { borderLeftColor: area.color.accent },
                      pressed && styles.activityCardPressed,
                    ]}
                    onPress={() => handleThreadPress(activity.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${activity.name}`}
                  >
                    <View style={styles.cardTopRow}>
                      <Text style={styles.activityName} numberOfLines={1}>
                        {activity.name}
                      </Text>
                      <View
                        style={[
                          styles.stateBadge,
                          { backgroundColor: STATE_BADGE_COLORS[activity.state] },
                        ]}
                      >
                        <Text style={styles.stateBadgeText}>
                          {STATE_LABELS[activity.state]}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.lastTouched}>
                      {activity.lastTouchedAt ? formatLastTouched(activity.lastTouchedAt) : "New"}
                    </Text>
                    <Text style={styles.nudgeLabel}>
                      {formatGentleIntervalLabel(activity.gentleIntervalDays)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          </View>
        )}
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
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: Spacing.screenBottomPadding,
  },

  // ─── Filter Chips ─────────────────────────────────
  filterSection: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
    backgroundColor: Colors.light.surface,
    marginBottom: Spacing.lg,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRowContent: {
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.screenPadding + Spacing.lg,
    gap: Spacing.sm,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    gap: Spacing.xs,
  },
  filterChipActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  filterChipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  filterChipCount: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
  filterChipCountActive: {
    color: "rgba(255, 255, 255, 0.8)",
  },

  // ─── Empty State ──────────────────────────────────
  emptyContainer: {
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.screenPadding,
  },

  resultsContainer: {
    paddingHorizontal: Spacing.screenPadding,
  },

  // ─── Area Section (match Overview LifeAreaSection spacing) ─────
  areaSection: {
    marginBottom: Spacing.lg,
  },
  areaHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sectionHeaderGap,
  },
  areaCardList: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  areaAccentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.sm,
  },
  areaName: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
    flex: 1,
  },
  areaNameLink: {},
  areaCount: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
  areaChevron: {
    marginLeft: Spacing.xs,
  },

  // ─── Activity Card (internal type still Activity) ────────────────
  activityCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.itemGap,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderLeftWidth: 3,
  },
  activityCardPressed: {
    opacity: 0.7,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  activityName: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  stateBadge: {
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
  },
  stateBadgeText: {
    ...Typography.metadata,
    color: "#ffffff",
    fontWeight: "600",
  },
  lastTouched: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  nudgeLabel: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
});
