/**
 * "What's Next?" gentle intentions section.
 *
 * Shows active activities that haven't been touched in the last 7 days
 * as soft suggestions. Framed as an invitation, not a to-do list.
 *
 * - "Anything you'd like to reconnect with?"
 * - Tappable activity chips that navigate to detail
 * - Hidden when all active activities were touched this week (celebration by absence)
 */

import { useMemo, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import type { Activity } from "@/lib/api/types";

interface WhatsNextSectionProps {
  activities: Activity[];
}

/**
 * Get activities that have NOT been touched in the last 7 days.
 */
function getUntouchedThisWeek(
  activities: Activity[],
  now: Date = new Date()
): Activity[] {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  return activities.filter((a) => {
    if (!a.lastTouchedAt) return true; // Never touched = untouched
    return new Date(a.lastTouchedAt).getTime() < sevenDaysAgo;
  });
}

export function WhatsNextSection({ activities }: WhatsNextSectionProps) {
  const router = useRouter();

  const untouched = useMemo(
    () => getUntouchedThisWeek(activities),
    [activities]
  );

  const handlePress = useCallback(
    (activityId: string) => {
      router.push(`/activity/${activityId}`);
    },
    [router]
  );

  // Hidden when no activities or all were touched this week
  if (activities.length === 0 || untouched.length === 0) return null;

  return (
    <View style={styles.container}>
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
            onPress={() => handlePress(activity.id)}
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
    marginBottom: 20,
  },
  heading: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    fontStyle: "italic",
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipPressed: {
    backgroundColor: Colors.light.background,
    borderColor: Colors.light.tint,
  },
  chipText: {
    fontSize: 14,
    color: Colors.light.text,
    fontWeight: "500",
  },
});
