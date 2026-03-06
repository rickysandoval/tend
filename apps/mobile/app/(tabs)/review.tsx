/**
 * Review tab — "What did I do this week/month?"
 *
 * Range selector (This week / This month), day-by-day timeline of touchpoints,
 * optional objectives-completed block. Calm, look-back only; no metrics or guilt.
 * Touchpoints are grouped by calendar day (user local time).
 */

import { useMemo, useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useQuery } from "@tanstack/react-query";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useTouchpointsInRange } from "@/hooks/use-touchpoints";
import { useThreads } from "@/hooks/use-threads";
import { useLifeAreas } from "@/hooks/use-life-areas";
import { listObjectives } from "@/lib/api/objectives";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import { resolveLifeAreaColor, type ResolvedLifeAreaColor } from "@/lib/life-areas";
import type { Touchpoint, Thread, LifeArea, Objective } from "@/lib/api/types";

export type ReviewRange = "week" | "month";

function getSinceForRange(range: ReviewRange): string {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === "week") {
    start.setDate(start.getDate() - 6); // 7 days including today
  } else {
    start.setDate(start.getDate() - 29); // 30 days including today
  }
  return start.toISOString();
}

/** Local calendar date key YYYY-MM-DD from ISO timestamp. */
function getDayKey(timestamp: string): string {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Day label for timeline: "Today", "Yesterday", or "Weekday, Mon 1". */
function formatDayLabel(dayKey: string): string {
  const [y, m, day] = dayKey.split("-").map(Number);
  const date = new Date(y, m - 1, day);
  const now = new Date();
  const todayKey = getDayKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDayKey(yesterday.toISOString());
  if (dayKey === todayKey) return "Today";
  if (dayKey === yesterdayKey) return "Yesterday";
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

const RANGE_OPTIONS: { value: ReviewRange; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

interface DayGroup {
  dayKey: string;
  touchpoints: Touchpoint[];
  threadIds: string[];
}

function groupTouchpointsByDay(touchpoints: Touchpoint[]): DayGroup[] {
  const byDay = new Map<string, Touchpoint[]>();
  for (const tp of touchpoints) {
    const key = getDayKey(tp.timestamp);
    const list = byDay.get(key) ?? [];
    list.push(tp);
    byDay.set(key, list);
  }
  const groups: DayGroup[] = [];
  for (const [dayKey, list] of byDay) {
    const threadIds = [...new Set(list.map((tp) => tp.threadId))];
    groups.push({ dayKey, touchpoints: list, threadIds });
  }
  groups.sort((a, b) => b.dayKey.localeCompare(a.dayKey));
  return groups;
}

/** Fill in days with no touchpoints between the earliest data day and today. */
function fillEmptyDays(groups: DayGroup[]): DayGroup[] {
  if (groups.length === 0) return [];

  const groupMap = new Map(groups.map((g) => [g.dayKey, g]));
  // groups is sorted desc, so last entry is the earliest
  const earliestKey = groups[groups.length - 1].dayKey;
  const todayKey = getDayKey(new Date().toISOString());

  const result: DayGroup[] = [];
  const [ey, em, ed] = earliestKey.split("-").map(Number);
  const current = new Date(ey, em - 1, ed);
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const today = new Date(ty, tm - 1, td);

  while (current <= today) {
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, "0");
    const d = String(current.getDate()).padStart(2, "0");
    const key = `${y}-${m}-${d}`;
    result.push(groupMap.get(key) ?? { dayKey: key, touchpoints: [], threadIds: [] });
    current.setDate(current.getDate() + 1);
  }

  return result.sort((a, b) => b.dayKey.localeCompare(a.dayKey));
}

export default function ReviewScreen() {
  const router = useRouter();
  const [range, setRange] = useState<ReviewRange>("week");
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [showAllObjectives, setShowAllObjectives] = useState(false);
  const OBJECTIVES_INITIAL_LIMIT = 5;
  const since = useMemo(() => getSinceForRange(range), [range]);
  const { data, isLoading, isRefetching, isError, error, refetch } =
    useTouchpointsInRange(since);
  const threadsQuery = useThreads({ limit: 200 });
  const lifeAreasQuery = useLifeAreas();
  const threads: Thread[] = threadsQuery.data?.data ?? [];
  const lifeAreas: LifeArea[] = lifeAreasQuery.data?.data ?? [];
  const threadMap = useMemo(() => {
    const map = new Map<string, { name: string; lifeAreaName: string; color: ResolvedLifeAreaColor }>();
    const laById = new Map(lifeAreas.map((la) => [la.id, la]));
    for (const t of threads) {
      const lifeArea = t.lifeAreaId ? laById.get(t.lifeAreaId) : undefined;
      map.set(t.id, {
        name: t.name,
        lifeAreaName: lifeArea?.name ?? "Other",
        color: resolveLifeAreaColor(lifeArea),
      });
    }
    return map;
  }, [threads, lifeAreas]);
  const touchpoints = data?.data ?? [];
  const dayGroups = useMemo(() => fillEmptyDays(groupTouchpointsByDay(touchpoints)), [touchpoints]);
  const hasTouchpoints = touchpoints.length > 0;

  const completedObjectivesQuery = useQuery({
    queryKey: ["objectives", "completed"],
    queryFn: () => listObjectives({ status: "completed", limit: 200 }),
  });
  const archivedObjectivesQuery = useQuery({
    queryKey: ["objectives", "archived"],
    queryFn: () => listObjectives({ status: "archived", limit: 200 }),
  });
  const objectivesCompletedInRange = useMemo(() => {
    const completed = completedObjectivesQuery.data?.data ?? [];
    const archived = archivedObjectivesQuery.data?.data ?? [];
    const rangeEnd = new Date().toISOString();
    return [...completed, ...archived]
      .filter(
        (obj: Objective) =>
          obj.completedAt &&
          obj.completedAt >= since &&
          obj.completedAt <= rangeEnd
      )
      .sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  }, [completedObjectivesQuery.data?.data, archivedObjectivesQuery.data?.data, since]);

  const refreshing = isRefetching || threadsQuery.isRefetching || completedObjectivesQuery.isRefetching || archivedObjectivesQuery.isRefetching;
  const onRefresh = useCallback(() => {
    refetch();
    threadsQuery.refetch();
    lifeAreasQuery.refetch();
    completedObjectivesQuery.refetch();
    archivedObjectivesQuery.refetch();
  }, [refetch, threadsQuery, lifeAreasQuery, completedObjectivesQuery, archivedObjectivesQuery]);

  const toggleDay = useCallback((dayKey: string) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayKey)) next.delete(dayKey);
      else next.add(dayKey);
      return next;
    });
  }, []);

  const emptyTitle =
    range === "week"
      ? "Nothing this week yet"
      : "Nothing this month yet";
  const emptyHint =
    range === "week"
      ? "A quiet week. That's okay too."
      : "A quiet month. That's okay too.";

  const isLoadingData = isLoading || threadsQuery.isLoading || lifeAreasQuery.isLoading;
  if (isLoadingData && !data) {
    return (
      <View style={styles.screenContainer}>
        <LoadingView message="Loading…" />
      </View>
    );
  }
  if (isError) {
    return (
      <View style={styles.screenContainer}>
        <ErrorView
          message={error?.message ?? "Something went wrong"}
          onRetry={() => refetch()}
        />
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.heading}>Review</Text>
      <Text style={styles.subtext}>What you've been up to</Text>

      <View style={styles.rangeRow}>
        {RANGE_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => setRange(opt.value)}
            style={[
              styles.rangeChip,
              range === opt.value && styles.rangeChipActive,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: range === opt.value }}
            accessibilityLabel={opt.label}
          >
            <Text
              style={[
                styles.rangeChipText,
                range === opt.value && styles.rangeChipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!hasTouchpoints ? (
        <EmptyView title={emptyTitle} hint={emptyHint} />
      ) : null}

      {hasTouchpoints && objectivesCompletedInRange.length > 0 ? (
        <View style={styles.objectivesSection}>
          <Text style={styles.objectivesSectionTitle}>
            {range === "week"
              ? "Objectives completed this week"
              : "Objectives completed this month"}
          </Text>
          <View style={styles.objectiveList}>
            {(showAllObjectives
              ? objectivesCompletedInRange
              : objectivesCompletedInRange.slice(0, OBJECTIVES_INITIAL_LIMIT)
            ).map((obj) => {
              const info = threadMap.get(obj.threadId);
              return (
                <Pressable
                  key={obj.id}
                  style={({ pressed }) => [
                    styles.objectiveRow,
                    info && { borderLeftColor: info.color.accent },
                    pressed && styles.threadRowPressed,
                  ]}
                  onPress={() => router.push(`/thread/${obj.threadId}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${obj.label}${info ? `, ${info.name}` : ""}`}
                >
                  <Text style={styles.objectiveLabel} numberOfLines={1}>
                    {obj.label}
                  </Text>
                  <Text style={styles.objectiveThread} numberOfLines={1}>
                    {info?.name ?? "Unknown thread"}
                  </Text>
                </Pressable>
              );
            })}
            {objectivesCompletedInRange.length > OBJECTIVES_INITIAL_LIMIT && (
              <Pressable
                onPress={() => setShowAllObjectives((v) => !v)}
                style={styles.showMoreButton}
                accessibilityRole="button"
                accessibilityLabel={showAllObjectives ? "Show fewer objectives" : `Show ${objectivesCompletedInRange.length - OBJECTIVES_INITIAL_LIMIT} more objectives`}
              >
                <Text style={styles.showMoreText}>
                  {showAllObjectives
                    ? "Show less"
                    : `Show ${objectivesCompletedInRange.length - OBJECTIVES_INITIAL_LIMIT} more`}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : null}

      {hasTouchpoints ? (
        <View style={styles.timeline}>
          {dayGroups.map((group) => {
            const expanded = expandedDays.has(group.dayKey);
            const hasNotes = group.touchpoints.some((tp) => tp.note?.trim());
            return (
              <View key={group.dayKey} style={styles.dayBlock}>
                <Pressable
                  onPress={() => hasNotes && toggleDay(group.dayKey)}
                  style={styles.dayHeader}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDayLabel(group.dayKey)}${hasNotes ? ", expand for notes" : ""}`}
                >
                  <Text style={styles.dayLabel}>
                    {formatDayLabel(group.dayKey)}
                  </Text>
                  {hasNotes && (
                    <FontAwesome
                      name={expanded ? "chevron-down" : "chevron-right"}
                      size={14}
                      color={Colors.light.textSecondary}
                    />
                  )}
                </Pressable>
                <View style={styles.threadList}>
                  {group.threadIds.length === 0 && (
                    <Text style={styles.emptyDayText}>No activity</Text>
                  )}
                  {group.threadIds.map((threadId) => {
                    const info = threadMap.get(threadId);
                    const name = info?.name ?? "Unknown thread";
                    const lifeAreaName = info?.lifeAreaName ?? "";
                    return (
                      <Pressable
                        key={threadId}
                        style={({ pressed }) => [
                          styles.threadRow,
                          info && { borderLeftColor: info.color.accent },
                          pressed && styles.threadRowPressed,
                        ]}
                        onPress={() => router.push(`/thread/${threadId}`)}
                        accessibilityRole="button"
                        accessibilityLabel={`${name}${lifeAreaName ? `, ${lifeAreaName}` : ""}`}
                      >
                        <Text style={styles.threadName} numberOfLines={1}>
                          {name}
                        </Text>
                        {lifeAreaName ? (
                          <Text style={styles.lifeAreaName} numberOfLines={1}>
                            {lifeAreaName}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
                {expanded && hasNotes && (
                  <View style={styles.notesBlock}>
                    {group.touchpoints
                      .filter((tp) => tp.note?.trim())
                      .map((tp) => {
                        const info = threadMap.get(tp.threadId);
                        return (
                          <View key={tp.id} style={styles.noteRow}>
                            {info && (
                              <Text style={styles.noteThreadLabel}>
                                {info.name}
                              </Text>
                            )}
                            <Text style={styles.noteText}>{tp.note?.trim()}</Text>
                          </View>
                        );
                      })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ) : null}

    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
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
  rangeRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  rangeChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 8,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
    flexShrink: 0,
  },
  rangeChipActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  rangeChipText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  rangeChipTextActive: {
    color: Colors.light.surface,
    fontWeight: "600",
  },
  timeline: {
    marginTop: Spacing.sm,
  },
  dayBlock: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
  },
  dayLabel: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
  },
  threadList: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  threadRow: {
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
    paddingRight: 0,
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.border,
  },
  threadRowPressed: {
    opacity: 0.7,
  },
  emptyDayText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    paddingVertical: Spacing.xs,
    fontStyle: "italic",
  },
  threadName: {
    ...Typography.body,
    color: Colors.light.text,
  },
  lifeAreaName: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  notesBlock: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
    gap: Spacing.sm,
  },
  noteRow: {
    paddingTop: Spacing.sm,
  },
  noteThreadLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: 2,
  },
  noteText: {
    ...Typography.body,
    color: Colors.light.text,
    fontStyle: "italic",
  },
  objectivesSection: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: Spacing.lg,
    overflow: "hidden",
  },
  objectivesSectionTitle: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
  },
  objectiveList: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  objectiveRow: {
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
    paddingRight: 0,
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.border,
  },
  objectiveLabel: {
    ...Typography.body,
    color: Colors.light.text,
  },
  objectiveThread: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  showMoreButton: {
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
  showMoreText: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "600",
  },
});
