/**
 * ActivityCard — presentational component for a single activity in a list.
 * Displays name, category, and last-touched time.
 * Tapping navigates to the activity detail screen.
 */

import { Pressable, Text, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import type { Activity } from "@tldr/domain";

import Colors from "@/constants/Colors";
import { formatLastTouched } from "@/lib/activity-helpers";

interface ActivityCardProps {
  activity: Activity;
}

export function ActivityCard({ activity }: ActivityCardProps) {
  const router = useRouter();

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => router.push(`/activity/${activity.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`View ${activity.name}`}
    >
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>
          {activity.name}
        </Text>
        {activity.category ? (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{activity.category}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.lastTouched}>
        {formatLastTouched(activity.lastTouchedAt)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardPressed: {
    opacity: 0.7,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  categoryText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  lastTouched: {
    fontSize: 13,
    color: Colors.light.textMuted,
  },
});
