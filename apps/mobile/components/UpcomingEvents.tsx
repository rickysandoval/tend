/**
 * UpcomingEvents — displays calendar events for the next 7 days.
 *
 * Behavior:
 *  - Shows events grouped by day
 *  - Shows a friendly "not connected" state when calendar is unlinked
 *  - Never crashes on error — shows empty or fallback state
 */

import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { CalendarEvent } from "@/lib/api/types";
import Colors from "@/constants/Colors";

interface UpcomingEventsProps {
  events: CalendarEvent[];
  connected: boolean;
  isLoading?: boolean;
}

// --- Date helpers ---

function formatDayHeader(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, tomorrow)) return "Tomorrow";

  return date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getDayKey(dateStr: string): string {
  const date = new Date(dateStr);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// --- Grouping ---

interface DayGroup {
  dayKey: string;
  label: string;
  events: CalendarEvent[];
}

function groupByDay(events: CalendarEvent[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();

  for (const event of events) {
    const key = getDayKey(event.start);
    if (!groups.has(key)) {
      groups.set(key, {
        dayKey: key,
        label: formatDayHeader(event.start),
        events: [],
      });
    }
    groups.get(key)!.events.push(event);
  }

  return Array.from(groups.values());
}

// --- Components ---

function EventItem({ event }: { event: CalendarEvent }) {
  return (
    <View style={styles.eventItem}>
      <View style={styles.timeBadge}>
        <Text style={styles.timeText}>
          {event.allDay ? "All day" : formatTime(event.start)}
        </Text>
      </View>
      <Text style={styles.eventSummary} numberOfLines={1}>
        {event.summary}
      </Text>
    </View>
  );
}

export function UpcomingEvents({
  events,
  connected,
  isLoading,
}: UpcomingEventsProps) {
  const groups = useMemo(() => groupByDay(events), [events]);

  // Not connected — show friendly hint
  if (!connected && !isLoading) {
    return null; // Silently hide when not connected
  }

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upcoming</Text>
        <View style={styles.loadingCard}>
          <Text style={styles.loadingText}>Loading calendar…</Text>
        </View>
      </View>
    );
  }

  // Connected but no events
  if (events.length === 0) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upcoming</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No events this week</Text>
          <Text style={styles.emptyHint}>Your calendar looks clear</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section} dataSet={{ component: "UpcomingEvents" }}>
      <Text style={styles.sectionTitle}>Upcoming</Text>
      {groups.map((group) => (
        <View key={group.dayKey} style={styles.dayGroup}>
          <Text style={styles.dayLabel}>{group.label}</Text>
          {group.events.map((event) => (
            <EventItem key={event.id} event={event} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.light.text,
    marginBottom: 12,
  },
  dayGroup: {
    marginBottom: 12,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.textSecondary,
    marginBottom: 6,
  },
  eventItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  timeBadge: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
    minWidth: 60,
    alignItems: "center",
  },
  timeText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.light.tint,
  },
  eventSummary: {
    fontSize: 15,
    color: Colors.light.text,
    flex: 1,
  },
  loadingCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  loadingText: {
    fontSize: 14,
    color: Colors.light.textMuted,
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: Colors.light.textMuted,
  },
});
