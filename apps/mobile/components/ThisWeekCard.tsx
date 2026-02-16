/**
 * "This Week" reflection card — life-area-aware.
 *
 * Speaks in life area terms when life areas are assigned:
 *   - Active areas: "This week you connected with Music and Projects"
 *   - Quiet areas: "Self Care has been quiet — ready when you are"
 *   - Single-activity areas use the activity name instead of area name
 *
 * Uses lifeAreaId + lifeAreas for consistent color mapping across the app.
 * Fallback: when no life areas are assigned, uses activity-level language.
 */

import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";

import Colors, { LifeAreaColors } from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { resolveLifeAreaColor, UNCATEGORIZED_AREA_NAME } from "@/lib/life-areas";
import type { Activity, LifeArea } from "@/lib/api/types";

interface ThisWeekCardProps {
  activities: Activity[];
  lifeAreas?: LifeArea[];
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
  /** Life area accent color for this area */
  accentColor: string;
}

/**
 * Group activities by life area and summarize each area's week status.
 * Uses lifeAreaId for consistent color mapping.
 */
function summarizeWeekByArea(
  activities: Activity[],
  lifeAreas: LifeArea[],
  now: Date = new Date()
): { areas: AreaWeekSummary[]; hasLifeAreas: boolean } {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const areaById = new Map(lifeAreas.map((la) => [la.id, la]));

  const hasLifeAreas = activities.some((a) => a.lifeAreaId);

  if (!hasLifeAreas) {
    return { areas: [], hasLifeAreas: false };
  }

  const groupMap = new Map<
    string | null,
    { activities: Activity[]; touched: boolean }
  >();

  for (const a of activities) {
    const key = a.lifeAreaId ?? null;
    const existing = groupMap.get(key);
    const touched = wasTouchedThisWeek(a, sevenDaysAgo);

    if (existing) {
      existing.activities.push(a);
      if (touched) existing.touched = true;
    } else {
      groupMap.set(key, { activities: [a], touched });
    }
  }

  const areas: AreaWeekSummary[] = [];
  for (const [lifeAreaId, data] of groupMap) {
    const lifeArea = lifeAreaId ? areaById.get(lifeAreaId) : undefined;
    const name = lifeArea?.name ?? UNCATEGORIZED_AREA_NAME;
    const color = lifeAreaId
      ? resolveLifeAreaColor(lifeArea)
      : LifeAreaColors[0];
    const displayName =
      data.activities.length === 1 ? data.activities[0].name : name;

    areas.push({
      displayName,
      touchedThisWeek: data.touched,
      count: data.activities.length,
      accentColor: color.accent,
    });
  }

  return { areas, hasLifeAreas: true };
}

/**
 * Render a list of area names with their colors in natural language.
 * "Projects, Health/Self Care, and Music"
 */
function AreaNameList({
  areas,
  style,
}: {
  areas: AreaWeekSummary[];
  style?: object;
}) {
  if (areas.length === 0) return null;
  if (areas.length === 1) {
    return (
      <Text style={[styles.areaNames, style, { color: areas[0].accentColor }]}>
        {areas[0].displayName}
      </Text>
    );
  }
  if (areas.length === 2) {
    return (
      <>
        <Text style={[styles.areaNames, style, { color: areas[0].accentColor }]}>
          {areas[0].displayName}
        </Text>
        {" and "}
        <Text style={[styles.areaNames, style, { color: areas[1].accentColor }]}>
          {areas[1].displayName}
        </Text>
      </>
    );
  }
  const last = areas[areas.length - 1];
  const rest = areas.slice(0, -1);
  return (
    <>
      {rest.map((a, i) => (
        <Text key={a.displayName}>
          <Text style={[styles.areaNames, style, { color: a.accentColor }]}>
            {a.displayName}
          </Text>
          {i < rest.length - 1 ? ", " : ", and "}
        </Text>
      ))}
      <Text style={[styles.areaNames, style, { color: last.accentColor }]}>
        {last.displayName}
      </Text>
    </>
  );
}

/** Simple comma-separated list when no life area colors (fallback). */
function formatNameList(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function ThisWeekCard({
  activities,
  lifeAreas = [],
}: ThisWeekCardProps) {
  const { areas, hasLifeAreas } = useMemo(
    () => summarizeWeekByArea(activities, lifeAreas),
    [activities, lifeAreas]
  );

  // Don't show the card when there are no activities at all
  if (activities.length === 0) return null;

  // Fallback: no life areas assigned — use activity-level language
  if (!hasLifeAreas) {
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
          You connected with <AreaNameList areas={activeAreas} />.
        </Text>
      )}

      {/* Gentle mention of quiet areas */}
      {quietAreas.length > 0 && !isQuietWeek ? (
        <Text style={styles.quietMention}>
          <AreaNameList areas={quietAreas} style={{ fontStyle: "italic" }} />{" "}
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
