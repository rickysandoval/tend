/**
 * "This Week" reflection card — life-area-aware.
 *
 * Speaks in life area terms when categories are available:
 *   - Active areas: "This week you connected with Music and Projects"
 *   - Quiet areas: "Self Care has been quiet — ready when you are"
 *   - Single-activity areas use the activity name instead of area name
 *
 * Fallback: when no categories are assigned, uses activity-level language.
 * Always visible at the top of the Overview screen (contextual, not dismissable).
 */

import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { getLifeAreaColor } from "@/lib/life-areas";
import type { Activity } from "@/lib/api/types";

interface ThisWeekCardProps {
  activities: Activity[];
}

/** Check if an activity was actually touched in the last 7 days. */
function wasTouchedThisWeek(a: Activity, sevenDaysAgo: number): boolean {
  // Only count real touchpoints — creating an activity ≠ connecting with it
  if (!a.lastTouchedAt) return false;
  return new Date(a.lastTouchedAt).getTime() >= sevenDaysAgo;
}

interface AreaWeekSummary {
  /** Display name — area name or activity name for single-activity areas */
  displayName: string;
  /** Whether any activity in this area was touched this week */
  touchedThisWeek: boolean;
  /** Activity count in area */
  count: number;
  /** The accent color for this area */
  accentColor: string;
}

/**
 * Group activities by category and summarize each area's week status.
 */
function summarizeWeekByArea(
  activities: Activity[],
  now: Date = new Date()
): { areas: AreaWeekSummary[]; hasCategories: boolean } {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  // Check if any activities have categories
  const hasCategories = activities.some((a) => a.category?.trim());

  if (!hasCategories) {
    return { areas: [], hasCategories: false };
  }

  // Group by category
  const areaMap = new Map<
    string,
    { activities: Activity[]; touched: boolean }
  >();

  for (const a of activities) {
    const areaName = a.category?.trim() || "Other";
    const existing = areaMap.get(areaName);
    const touched = wasTouchedThisWeek(a, sevenDaysAgo);

    if (existing) {
      existing.activities.push(a);
      if (touched) existing.touched = true;
    } else {
      areaMap.set(areaName, { activities: [a], touched });
    }
  }

  const areas: AreaWeekSummary[] = [];
  for (const [name, data] of areaMap) {
    const color = getLifeAreaColor(name);
    // Single-activity areas use the activity name
    const displayName =
      data.activities.length === 1 ? data.activities[0].name : name;

    areas.push({
      displayName,
      touchedThisWeek: data.touched,
      count: data.activities.length,
      accentColor: color.accent,
    });
  }

  return { areas, hasCategories: true };
}

/**
 * Format a list of strings into natural language.
 * "Guitar, Writing, and Spanish"
 */
function formatNameList(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function ThisWeekCard({ activities }: ThisWeekCardProps) {
  const { areas, hasCategories } = useMemo(
    () => summarizeWeekByArea(activities),
    [activities]
  );

  // Don't show the card when there are no activities at all
  if (activities.length === 0) return null;

  // Fallback: no categories assigned — use activity-level language
  if (!hasCategories) {
    return <ThisWeekFallback activities={activities} />;
  }

  const activeAreas = areas.filter((a) => a.touchedThisWeek);
  const quietAreas = areas.filter((a) => !a.touchedThisWeek);
  const isQuietWeek = activeAreas.length === 0;

  return (
    <View style={styles.card} dataSet={{ component: "ThisWeekCard" }}>
      <Text style={styles.label}>This Week</Text>

      {isQuietWeek ? (
        <Text style={styles.quietMessage}>
          A quiet week. That's okay too.
        </Text>
      ) : (
        <Text style={styles.activeMessage}>
          You connected with{" "}
          <Text style={styles.areaNames}>
            {formatNameList(activeAreas.map((a) => a.displayName))}
          </Text>
          .
        </Text>
      )}

      {/* Gentle mention of quiet areas */}
      {quietAreas.length > 0 && !isQuietWeek ? (
        <Text style={styles.quietMention}>
          {formatNameList(quietAreas.map((a) => a.displayName))}{" "}
          {quietAreas.length === 1 ? "has" : "have"} been quiet — ready when
          you are.
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Fallback "This Week" card when no categories are assigned.
 * Uses the old activity-level language.
 */
function ThisWeekFallback({ activities }: { activities: Activity[] }) {
  const now = new Date();
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const touchedNames = activities
    .filter((a) => wasTouchedThisWeek(a, sevenDaysAgo))
    .map((a) => a.name);

  const isQuietWeek = touchedNames.length === 0;

  return (
    <View style={styles.card} dataSet={{ component: "ThisWeekCard" }}>
      <Text style={styles.label}>This Week</Text>
      {isQuietWeek ? (
        <Text style={styles.quietMessage}>
          A quiet week. That's okay too.
        </Text>
      ) : (
        <Text style={styles.activeMessage}>
          You reconnected with{" "}
          <Text style={styles.areaNames}>{formatNameList(touchedNames)}</Text>.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.cardPadding,
    marginBottom: Spacing.xl,
  },
  label: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  quietMessage: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    fontStyle: "italic",
  },
  activeMessage: {
    ...Typography.body,
    color: Colors.light.text,
  },
  areaNames: {
    fontWeight: "600",
  },
  quietMention: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: Spacing.sm,
    fontStyle: "italic",
  },
});
