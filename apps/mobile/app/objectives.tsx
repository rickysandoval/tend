/**
 * Objectives screen — open objectives grouped by thread.
 * UI matches thread detail (FocusItem-style cards). Section headers show thread name + life area chip.
 * Filter (persisted): multi-tier life area → threads; check/uncheck all; toggling area toggles all its threads.
 */

import { useMemo, useEffect, useRef, useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { useRouter, Stack } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Objective } from "@tldr/domain";
import type { ResolvedLifeAreaColor } from "@/lib/life-areas";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useOpenObjectives } from "@/hooks/use-objectives";
import { useActiveThreads } from "@/hooks/use-threads";
import { useLifeAreas } from "@/hooks/use-life-areas";
import { resolveLifeAreaColor, groupThreadsByLifeArea } from "@/lib/life-areas";
import {
  getObjectivesFilterExcluded,
  setObjectivesFilterExcluded,
} from "@/lib/objectives-filter-storage";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";
import { ObjectivesFilterSheet } from "@/components/ObjectivesFilterSheet";

function groupByThread(objectives: Objective[]): Map<string, Objective[]> {
  const map = new Map<string, Objective[]>();
  for (const obj of objectives) {
    const list = map.get(obj.threadId) ?? [];
    list.push(obj);
    map.set(obj.threadId, list);
  }
  return map;
}

interface ThreadMeta {
  name: string;
  lifeAreaName: string | null;
  lifeAreaColor: ResolvedLifeAreaColor | null;
}

export default function ObjectivesScreen() {
  const router = useRouter();
  const openQuery = useOpenObjectives();
  const threadsQuery = useActiveThreads();
  const lifeAreasQuery = useLifeAreas();

  const [excludedThreadIds, setExcludedThreadIds] = useState<Set<string>>(new Set());
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const filterHydrated = useRef(false);

  const threadMetaById = useMemo((): Map<string, ThreadMeta> => {
    const threads = threadsQuery.data?.data ?? [];
    const lifeAreas = lifeAreasQuery.data?.data ?? [];
    const areaById = new Map(lifeAreas.map((la) => [la.id, la]));
    const map = new Map<string, ThreadMeta>();
    for (const t of threads) {
      const lifeArea = t.lifeAreaId ? areaById.get(t.lifeAreaId) : undefined;
      const lifeAreaColor = lifeArea ? resolveLifeAreaColor(lifeArea) : null;
      map.set(t.id, {
        name: t.name,
        lifeAreaName: lifeArea?.name ?? null,
        lifeAreaColor,
      });
    }
    return map;
  }, [threadsQuery.data?.data, lifeAreasQuery.data?.data]);

  const grouped = useMemo(() => {
    const objectives = openQuery.data?.data ?? [];
    return groupByThread(objectives);
  }, [openQuery.data?.data]);

  const threadIdsWithObjectives = useMemo(
    () => new Set(grouped.keys()),
    [grouped]
  );

  const filterAreas = useMemo(() => {
    const threads = threadsQuery.data?.data ?? [];
    const lifeAreas = lifeAreasQuery.data?.data ?? [];
    const withObjectives = threads.filter((t) => threadIdsWithObjectives.has(t.id));
    const groups = groupThreadsByLifeArea(withObjectives, lifeAreas);
    return groups.filter((g) => g.threadCount > 0);
  }, [threadsQuery.data?.data, lifeAreasQuery.data?.data, threadIdsWithObjectives]);

  useEffect(() => {
    if (threadIdsWithObjectives.size === 0 || filterHydrated.current) return;
    const currentIds = threadIdsWithObjectives;
    getObjectivesFilterExcluded().then((stored) => {
      const valid = stored.filter((id) => currentIds.has(id));
      if (valid.length > 0) {
        setExcludedThreadIds(new Set(valid));
      }
      filterHydrated.current = true;
    });
  }, [threadIdsWithObjectives]);

  useEffect(() => {
    if (!filterHydrated.current) return;
    setObjectivesFilterExcluded([...excludedThreadIds]);
  }, [excludedThreadIds]);

  useEffect(() => {
    if (!filterHydrated.current || threadIdsWithObjectives.size === 0) return;
    setExcludedThreadIds((prev) => {
      const pruned = [...prev].filter((id) => threadIdsWithObjectives.has(id));
      return pruned.length === prev.size ? prev : new Set(pruned);
    });
  }, [threadIdsWithObjectives]);

  const handleExcludedChange = useCallback((next: Set<string>) => {
    setExcludedThreadIds(next);
  }, []);

  const sortedThreadIds = useMemo(() => {
    const included = [...grouped.keys()].filter(
      (id) => !excludedThreadIds.has(id) && threadMetaById.has(id)
    );
    return included.sort((a, b) => {
      const nameA = threadMetaById.get(a)?.name ?? "";
      const nameB = threadMetaById.get(b)?.name ?? "";
      return nameA.localeCompare(nameB);
    });
  }, [grouped, excludedThreadIds, threadMetaById]);

  if (openQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: "Objectives" }} />
        <LoadingView message="Loading objectives…" />
      </>
    );
  }

  if (openQuery.isError) {
    return (
      <>
        <Stack.Screen options={{ title: "Objectives" }} />
        <ErrorView
          message={openQuery.error?.message ?? "Couldn't load objectives"}
          onRetry={() => openQuery.refetch()}
        />
      </>
    );
  }

  const objectives = openQuery.data?.data ?? [];
  if (objectives.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: "Objectives" }} />
        <View style={styles.emptyContainer}>
          <EmptyView
            title="No open objectives"
            hint="Add some from a thread when you're ready"
          />
        </View>
      </>
    );
  }

  const filterActive = excludedThreadIds.size > 0;

  return (
    <>
      <Stack.Screen
        options={{
          title: "Objectives",
          headerRight: () => (
            <Pressable
              onPress={() => setFilterSheetVisible(true)}
              style={styles.filterButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={filterActive ? "Filter active" : "Filter threads"}
            >
              <FontAwesome
                name="sliders"
                size={18}
                color={filterActive ? Colors.light.tint : Colors.light.text}
              />
              {filterActive ? (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{excludedThreadIds.size}</Text>
                </View>
              ) : null}
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {sortedThreadIds.map((threadId) => {
          const meta = threadMetaById.get(threadId);
          const threadName = meta?.name ?? "Unknown thread";
          const list = grouped.get(threadId) ?? [];
          const lifeAreaName = meta?.lifeAreaName;
          const lifeAreaColor = meta?.lifeAreaColor;
          return (
            <View key={threadId} style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeader}>{threadName}</Text>
                {lifeAreaName ? (
                  <View
                    style={[
                      styles.lifeAreaChip,
                      lifeAreaColor && {
                        backgroundColor: lifeAreaColor.tint,
                        borderColor: lifeAreaColor.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.lifeAreaChipText,
                        lifeAreaColor && { color: lifeAreaColor.accent },
                      ]}
                      numberOfLines={1}
                    >
                      {lifeAreaName}
                    </Text>
                  </View>
                ) : null}
              </View>
              {list.map((obj) => (
                <Pressable
                  key={obj.id}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressed,
                  ]}
                  onPress={() => router.push(`/thread/${threadId}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${obj.label}, open thread ${threadName}`}
                >
                  <View style={styles.contentRow}>
                    <View style={styles.accent} />
                    <View style={styles.textArea}>
                      <Text style={styles.label} numberOfLines={2}>
                        {obj.label}
                      </Text>
                      {obj.target?.trim() ? (
                        <Text style={styles.target} numberOfLines={1}>
                          {obj.target.trim()}
                        </Text>
                      ) : null}
                    </View>
                    <FontAwesome
                      name="chevron-right"
                      size={14}
                      color={Colors.light.textMuted}
                      style={styles.chevron}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          );
        })}
      </ScrollView>
      <ObjectivesFilterSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        areas={filterAreas}
        excludedThreadIds={excludedThreadIds}
        onExcludedChange={handleExcludedChange}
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
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
  },
  emptyContainer: {
    flex: 1,
    paddingTop: Spacing.xxxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.sectionHeaderGap,
  },
  sectionHeader: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  lifeAreaChip: {
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: Spacing.badgePaddingV,
    borderRadius: Spacing.badgeRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
    maxWidth: 140,
  },
  lifeAreaChipText: {
    ...Typography.metadata,
    color: Colors.light.textSecondary,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.lg,
    paddingLeft: 0,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.light.borderLight,
  },
  cardPressed: {
    opacity: 0.7,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  accent: {
    width: 3,
    height: "70%",
    minHeight: 20,
    borderRadius: 2,
    backgroundColor: Colors.light.tint,
    marginLeft: Spacing.md,
    marginRight: Spacing.md,
  },
  textArea: {
    flex: 1,
  },
  label: {
    ...Typography.body,
    color: Colors.light.text,
  },
  target: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  chevron: {
    marginLeft: Spacing.sm,
  },
  filterButton: {
    padding: Spacing.sm,
    marginRight: Spacing.xs,
    position: "relative",
  },
  filterBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.light.tint,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    ...Typography.metadata,
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
});
