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
import { useThreadsByLifeArea } from "@/hooks/use-life-areas";
import { groupThreadsByLifeArea } from "@/lib/life-areas";
import { formatLastTouched, formatGentleIntervalLabel, effectiveLastTouched } from "@/lib/thread-helpers";
import { useResetDate } from "@/hooks/use-reset-date";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import { EditThreadSheet } from "@/components/EditThreadSheet";
import type { Thread, ThreadState } from "@/lib/api/types";

// ─── Filter Chip Definitions ─────────────────────────

type FilterValue = "all" | ThreadState;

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

const STATE_BADGE_COLORS: Record<ThreadState, string> = {
  active: Colors.light.statusActive,
  idea: Colors.light.statusIdea,
  completed: Colors.light.statusCompleted,
  archived: Colors.light.statusArchived,
};

const STATE_LABELS: Record<ThreadState, string> = {
  active: "Active",
  idea: "Idea",
  completed: "Completed",
  archived: "Archived",
};

// ─── Screen Component ────────────────────────────────

export default function AllThreadsScreen() {
  const router = useRouter();
  const { areas, allThreads, lifeAreas, isLoading, isError, error, refetch } =
    useThreadsByLifeArea();

  const [activeFilter, setActiveFilter] = useState<FilterValue>("active");
  const [editingThread, setEditingThread] = useState<Thread | null>(null);
  const resetDate = useResetDate();

  // Filter activities, then re-group by life area
  const filteredAreas = useMemo(() => {
    const filtered =
      activeFilter === "all"
        ? allThreads
        : allThreads.filter((t) => t.state === activeFilter);

    return groupThreadsByLifeArea(filtered, lifeAreas);
  }, [allThreads, activeFilter, lifeAreas]);

  // Count per filter for badge display
  const filterCounts = useMemo(() => {
    const counts: Record<FilterValue, number> = {
      all: allThreads.length,
      active: 0,
      idea: 0,
      completed: 0,
      archived: 0,
    };
    for (const t of allThreads) {
      counts[t.state] = (counts[t.state] || 0) + 1;
    }
    return counts;
  }, [allThreads]);

  const handleThreadPress = useCallback(
    (threadId: string) => {
      router.push(`/thread/${threadId}`);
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
                  {area.threadCount}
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

              {/* Thread cards: name/recency left; status + rhythm + edit right */}
              <View style={styles.areaCardList}>
                {area.threads.map((thread) => (
                  <View
                    key={thread.id}
                    style={[
                      styles.threadCard,
                      { borderLeftColor: area.color.accent },
                    ]}
                  >
                    <Pressable
                      style={({ pressed }) => [
                        styles.cardMain,
                        pressed && styles.threadCardPressed,
                      ]}
                      onPress={() => handleThreadPress(thread.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`View ${thread.name}`}
                    >
                      <View style={styles.cardLeft}>
                        <Text style={styles.threadName} numberOfLines={1}>
                          {thread.name}
                        </Text>
                        <Text style={styles.lastTouched}>
                          {effectiveLastTouched(thread.lastTouchedAt, resetDate)
                            ? formatLastTouched(effectiveLastTouched(thread.lastTouchedAt, resetDate)!)
                            : "New"}
                        </Text>
                      </View>
                      <View style={styles.cardRight}>
                        <View
                          style={[
                            styles.stateBadge,
                            { backgroundColor: STATE_BADGE_COLORS[thread.state] },
                          ]}
                        >
                          <Text style={styles.stateBadgeText}>
                            {STATE_LABELS[thread.state]}
                          </Text>
                        </View>
                        <Text style={styles.nudgeLabel}>
                          {formatGentleIntervalLabel(thread.gentleIntervalDays)}
                        </Text>
                        <Pressable
                          style={styles.editButton}
                          onPress={() => setEditingThread(thread)}
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${thread.name}`}
                        >
                          <FontAwesome
                            name="pencil"
                            size={14}
                            color={Colors.light.textMuted}
                          />
                        </Pressable>
                      </View>
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ))}
          </View>
        )}
      </ScrollView>
      {editingThread ? (
        <EditThreadSheet
          thread={editingThread}
          visible={true}
          onClose={() => setEditingThread(null)}
        />
      ) : null}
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

  // ─── Area Section ─────────────────────────────────────────────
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

  // ─── Thread Card (name/recency left; status + rhythm + edit right) ─────
  threadCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.itemGap,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderLeftWidth: 3,
  },
  threadCardPressed: {
    opacity: 0.7,
  },
  cardMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  cardLeft: {
    flex: 1,
    marginRight: Spacing.md,
  },
  cardRight: {
    alignItems: "flex-end",
  },
  threadName: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    marginBottom: Spacing.xs,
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
  editButton: {
    marginTop: Spacing.sm,
    padding: Spacing.xs,
  },
});
