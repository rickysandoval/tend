/**
 * "This Week" reflection card — shows which activities were touched
 * in the last 7 days.
 *
 * - Active week: "This week you reconnected with Guitar, Writing, and Spanish."
 * - Quiet week: "A quiet week. That's okay too."
 *
 * Always visible at the top of the Overview screen (contextual, not dismissable).
 * Derives from existing activity data — no new API calls.
 */

import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import type { Activity } from "@/lib/api/types";

interface ThisWeekCardProps {
  activities: Activity[];
}

/**
 * Get activities that were touched in the last 7 days.
 * Pure function — no side effects.
 */
function getTouchedThisWeek(
  activities: Activity[],
  now: Date = new Date()
): Activity[] {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  return activities.filter((a) => {
    if (!a.lastTouchedAt) return false;
    return new Date(a.lastTouchedAt).getTime() >= sevenDaysAgo;
  });
}

/**
 * Format activity names into a natural-language list.
 * "Guitar, Writing, and Spanish"
 */
function formatActivityNames(activities: Activity[]): string {
  const names = activities.map((a) => a.name);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function ThisWeekCard({ activities }: ThisWeekCardProps) {
  const touchedThisWeek = useMemo(
    () => getTouchedThisWeek(activities),
    [activities]
  );

  // Don't show the card when there are no activities at all
  if (activities.length === 0) return null;

  const isQuietWeek = touchedThisWeek.length === 0;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>This Week</Text>
      {isQuietWeek ? (
        <Text style={styles.quietMessage}>
          A quiet week. That's okay too.
        </Text>
      ) : (
        <Text style={styles.activeMessage}>
          You reconnected with{" "}
          <Text style={styles.activityNames}>
            {formatActivityNames(touchedThisWeek)}
          </Text>
          .
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 16,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  quietMessage: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    fontStyle: "italic",
    lineHeight: 22,
  },
  activeMessage: {
    fontSize: 15,
    color: Colors.light.text,
    lineHeight: 22,
  },
  activityNames: {
    fontWeight: "600",
  },
});
