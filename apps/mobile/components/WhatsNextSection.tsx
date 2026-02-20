/**
 * "What's Next?" gentle intentions section — life-area-aware.
 *
 * Shows threads that are (A) past their nudge time (gentleIntervalDays) or
 * (B) untouched for 30+ days. Single-thread areas render one tappable chip
 * (e.g. "Friends · 1w ago"); multi-thread areas show header + pills.
 *
 * Uses lifeAreaId + lifeAreas for consistent color mapping across the app.
 * Fallback: when no life areas exist, shows flat thread chips.
 */

import { useMemo, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import Colors, { LifeAreaColors } from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { resolveLifeAreaColor, UNCATEGORIZED_AREA_NAME } from "@/lib/life-areas";
import { isGentlyInactive } from "@/lib/thread-helpers";
import type { Thread, LifeArea } from "@/lib/api/types";

interface WhatsNextSectionProps {
  threads: Thread[];
  lifeAreas?: LifeArea[];
}

interface QuietArea {
  areaName: string;
  threads: Thread[];
  accentColor: string;
  /** For single-thread areas, use thread name as display name */
  isSingleThread: boolean;
}

function formatRecencyShort(isoOrDate: string | Date, now: Date = new Date()): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "today";
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/** Show if (A) has nudges and is past nudge time, or (B) untouched 30+ days. */
function isQuietForWhatsNext(thread: Thread, now: Date): boolean {
  if (isGentlyInactive(thread, now)) return true;
  const baseline = thread.lastTouchedAt ?? thread.createdAt;
  return now.getTime() - new Date(baseline).getTime() > THIRTY_DAYS_MS;
}

/**
 * Group quiet threads by life area.
 * Quiet = (A) gently inactive (past nudge interval) or (B) untouched 30+ days.
 * Uses lifeAreaId for consistent color mapping.
 */
function getQuietAreas(
  threads: Thread[],
  lifeAreas: LifeArea[],
  now: Date = new Date()
): { quietAreas: QuietArea[]; hasLifeAreas: boolean } {
  const hasLifeAreas = threads.some((t) => t.lifeAreaId);
  const areaById = new Map(lifeAreas.map((la) => [la.id, la]));

  const untouched = threads.filter((t) => isQuietForWhatsNext(t, now));

  if (untouched.length === 0 || !hasLifeAreas) {
    return {
      quietAreas: [],
      hasLifeAreas,
    };
  }

  const groupMap = new Map<string | null, Thread[]>();
  for (const t of untouched) {
    const key = t.lifeAreaId ?? null;
    const existing = groupMap.get(key);
    if (existing) {
      existing.push(t);
    } else {
      groupMap.set(key, [t]);
    }
  }

  const quietAreas: QuietArea[] = [];
  for (const [lifeAreaId, areaThreads] of groupMap) {
    const lifeArea = lifeAreaId ? areaById.get(lifeAreaId) : undefined;
    const areaName = lifeArea?.name ?? UNCATEGORIZED_AREA_NAME;
    const color = lifeAreaId
      ? resolveLifeAreaColor(lifeArea)
      : LifeAreaColors[0];
    quietAreas.push({
      areaName,
      threads: areaThreads,
      accentColor: color.accent,
      isSingleThread: areaThreads.length === 1,
    });
  }

  return { quietAreas, hasLifeAreas: true };
}

export function WhatsNextSection({
  threads,
  lifeAreas = [],
}: WhatsNextSectionProps) {
  const router = useRouter();

  const { quietAreas, hasLifeAreas } = useMemo(
    () => getQuietAreas(threads, lifeAreas),
    [threads, lifeAreas]
  );

  const handlePress = useCallback(
    (threadId: string) => {
      router.push(`/thread/${threadId}`);
    },
    [router]
  );

  // Hidden when no threads
  if (threads.length === 0) return null;

  // Fallback: no life areas — use flat thread chips
  if (!hasLifeAreas) {
    return (
      <WhatsNextFallback threads={threads} onPress={handlePress} />
    );
  }

  // Hidden when all areas have been touched this week
  if (quietAreas.length === 0) return null;

  const now = new Date();

  return (
    <View style={styles.container} dataSet={{ component: "WhatsNextSection" }}>
      <Text style={styles.heading}>
        Anything you'd like to reconnect with?
      </Text>

      {quietAreas.map((area) => (
        <View key={area.areaName} style={styles.areaGroup}>
          {area.isSingleThread ? (
            <Pressable
              style={({ pressed }) => [
                styles.chip,
                styles.singleChip,
                { borderColor: area.accentColor + "40" },
                pressed && [
                  styles.chipPressed,
                  { borderColor: area.accentColor },
                ],
              ]}
              onPress={() => handlePress(area.threads[0].id)}
            >
              <Text style={styles.chipText} numberOfLines={1}>
                <Text style={[styles.areaNameText, { color: area.accentColor }]}>
                  {area.threads[0].name}
                </Text>
                {" · "}
                {formatRecencyShort(
                  area.threads[0].lastTouchedAt ?? area.threads[0].createdAt,
                  now
                )}
              </Text>
            </Pressable>
          ) : (
            <>
              <Text style={styles.areaHint}>
                <Text style={[styles.areaNameText, { color: area.accentColor }]}>
                  {area.areaName}
                </Text>
              </Text>

              <View style={styles.chipContainer}>
                {area.threads.map((thread) => (
                  <Pressable
                    key={thread.id}
                    style={({ pressed }) => [
                      styles.chip,
                      { borderColor: area.accentColor + "40" },
                      pressed && [
                        styles.chipPressed,
                        { borderColor: area.accentColor },
                      ],
                    ]}
                    onPress={() => handlePress(thread.id)}
                  >
                    <Text style={styles.chipText} numberOfLines={1}>
                      <Text style={[styles.areaNameText, { color: area.accentColor }]}>
                        {thread.name}
                      </Text>
                      {" · "}
                      {formatRecencyShort(
                        thread.lastTouchedAt ?? thread.createdAt,
                        now
                      )}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

/**
 * Fallback — flat thread chips when no categories exist.
 */
function WhatsNextFallback({
  threads,
  onPress,
}: {
  threads: Thread[];
  onPress: (id: string) => void;
}) {
  const now = new Date();
  const untouched = threads.filter((t) => isQuietForWhatsNext(t, now));

  if (untouched.length === 0) return null;

  return (
    <View style={styles.container} dataSet={{ component: "WhatsNextSection" }}>
      <Text style={styles.heading}>
        Anything you'd like to reconnect with?
      </Text>
      <View style={styles.chipContainer}>
        {untouched.map((thread) => (
          <Pressable
            key={thread.id}
            style={({ pressed }) => [
              styles.chip,
              pressed && styles.chipPressed,
            ]}
            onPress={() => onPress(thread.id)}
          >
            <Text style={styles.chipText} numberOfLines={1}>
              {thread.name}
              {" · "}
              {formatRecencyShort(
                thread.lastTouchedAt ?? thread.createdAt,
                now
              )}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.xl,
  },
  heading: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontStyle: "italic",
    marginBottom: Spacing.sectionHeaderGap,
  },

  // ─── Area Group ─────────────────────────────
  areaGroup: {
    marginBottom: Spacing.lg,
  },
  areaHint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginBottom: Spacing.sm,
  },
  areaNameText: {
    fontWeight: "600",
  },

  // ─── Chips ──────────────────────────────────
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  singleChip: {
    alignSelf: "flex-start",
  },
  chip: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 20,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  chipPressed: {
    backgroundColor: Colors.light.background,
  },
  chipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
});
