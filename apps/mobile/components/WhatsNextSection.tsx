/**
 * "What's Next?" gentle intentions section — life-area-aware.
 *
 * Groups untouched activities by their life area:
 *   - "Music · 2w ago"
 *   - Single-activity areas: "Guitar · 12d ago"
 *
 * Hidden when all areas have been touched this week (celebration by absence).
 * Fallback: when no categories exist, shows flat activity chips (original behavior).
 */

import { useMemo, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { getLifeAreaColor } from "@/lib/life-areas";
import type { Activity } from "@/lib/api/types";

interface WhatsNextSectionProps {
  activities: Activity[];
}

interface QuietArea {
  areaName: string;
  activities: Activity[];
  accentColor: string;
  /** For single-activity areas, use activity name as display name */
  isSingleActivity: boolean;
  /** Neutral recency label for display (e.g. "2d ago") */
  recencyLabel: string;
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

/**
 * Group untouched-this-week activities by life area.
 */
function getQuietAreas(
  activities: Activity[],
  now: Date = new Date()
): { quietAreas: QuietArea[]; hasCategories: boolean } {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const hasCategories = activities.some((a) => a.category?.trim());

  // Get untouched activities — use (lastTouchedAt ?? createdAt) as baseline
  const untouched = activities.filter((a) => {
    const baseline = a.lastTouchedAt ?? a.createdAt;
    return new Date(baseline).getTime() < sevenDaysAgo;
  });

  if (untouched.length === 0 || !hasCategories) {
    return {
      quietAreas: [],
      hasCategories,
    };
  }

  // Group by category
  const areaMap = new Map<string, Activity[]>();
  for (const a of untouched) {
    const areaName = a.category?.trim() || "Other";
    const existing = areaMap.get(areaName);
    if (existing) {
      existing.push(a);
    } else {
      areaMap.set(areaName, [a]);
    }
  }

  const quietAreas: QuietArea[] = [];
  for (const [name, areaActivities] of areaMap) {
    const color = getLifeAreaColor(name);
    const mostRecentBaseline = areaActivities
      .map((a) => new Date(a.lastTouchedAt ?? a.createdAt).getTime())
      .reduce((max, t) => Math.max(max, t), 0);
    quietAreas.push({
      areaName: name,
      activities: areaActivities,
      accentColor: color.accent,
      isSingleActivity: areaActivities.length === 1,
      recencyLabel: formatRecencyShort(new Date(mostRecentBaseline), now),
    });
  }

  return { quietAreas, hasCategories: true };
}

export function WhatsNextSection({ activities }: WhatsNextSectionProps) {
  const router = useRouter();

  const { quietAreas, hasCategories } = useMemo(
    () => getQuietAreas(activities),
    [activities]
  );

  const handlePress = useCallback(
    (activityId: string) => {
      router.push(`/activity/${activityId}`);
    },
    [router]
  );

  // Hidden when no activities
  if (activities.length === 0) return null;

  // Fallback: no categories — use flat activity chips
  if (!hasCategories) {
    return (
      <WhatsNextFallback activities={activities} onPress={handlePress} />
    );
  }

  // Hidden when all areas have been touched this week
  if (quietAreas.length === 0) return null;

  return (
    <View style={styles.container} dataSet={{ component: "WhatsNextSection" }}>
      <Text style={styles.heading}>
        Anything you'd like to reconnect with?
      </Text>

      {quietAreas.map((area) => (
        <View key={area.areaName} style={styles.areaGroup}>
          {area.isSingleActivity ? (
            <Text style={styles.areaHint}>
              <Text style={[styles.areaNameText, { color: area.accentColor }]}>
                {area.activities[0].name}
              </Text>{" "}
              · {area.recencyLabel}
            </Text>
          ) : (
            <Text style={styles.areaHint}>
              <Text style={[styles.areaNameText, { color: area.accentColor }]}>
                {area.areaName}
              </Text>{" "}
              · {area.recencyLabel}
            </Text>
          )}

          <View style={styles.chipContainer}>
            {area.activities.map((activity) => (
              <Pressable
                key={activity.id}
                style={({ pressed }) => [
                  styles.chip,
                  { borderColor: area.accentColor + "40" },
                  pressed && [
                    styles.chipPressed,
                    { borderColor: area.accentColor },
                  ],
                ]}
                onPress={() => handlePress(activity.id)}
              >
                <Text style={styles.chipText} numberOfLines={1}>
                  {activity.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Fallback — flat activity chips when no categories exist.
 */
function WhatsNextFallback({
  activities,
  onPress,
}: {
  activities: Activity[];
  onPress: (id: string) => void;
}) {
  const now = new Date();
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const untouched = activities.filter((a) => {
    const baseline = a.lastTouchedAt ?? a.createdAt;
    return new Date(baseline).getTime() < sevenDaysAgo;
  });

  if (untouched.length === 0) return null;

  return (
    <View style={styles.container} dataSet={{ component: "WhatsNextSection" }}>
      <Text style={styles.heading}>
        Anything you'd like to reconnect with?
      </Text>
      <View style={styles.chipContainer}>
        {untouched.map((activity) => (
          <Pressable
            key={activity.id}
            style={({ pressed }) => [
              styles.chip,
              pressed && styles.chipPressed,
            ]}
            onPress={() => onPress(activity.id)}
          >
            <Text style={styles.chipText} numberOfLines={1}>
              {activity.name}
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
    borderColor: Colors.light.tint,
  },
  chipText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "500",
  },
});
