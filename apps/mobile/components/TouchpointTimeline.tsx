/**
 * TouchpointTimeline — renders touchpoints in reverse-chronological order.
 *
 * Each entry shows:
 *  - Relative/absolute timestamp
 *  - Source badge (manual, mva, agent)
 *  - Optional note
 *
 * Long-press on an entry opens the edit sheet (via `onLongPress` callback).
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import type { Touchpoint } from "@/lib/api/types";
import Colors from "@/constants/Colors";

interface TouchpointTimelineProps {
  touchpoints: Touchpoint[];
  /** Called on long-press of a touchpoint entry */
  onLongPress?: (touchpoint: Touchpoint) => void;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  mva: "MVA",
  agent: "Agent",
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return `Today at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  if (diffDays === 1) {
    return `Yesterday at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

function TouchpointEntry({
  touchpoint,
  onLongPress,
}: {
  touchpoint: Touchpoint;
  onLongPress?: (touchpoint: Touchpoint) => void;
}) {
  return (
    <Pressable
      style={styles.entry}
      onLongPress={onLongPress ? () => onLongPress(touchpoint) : undefined}
      delayLongPress={400}
      accessibilityHint={onLongPress ? "Long press to edit" : undefined}
    >
      <View style={styles.dotColumn}>
        <View style={styles.dot} />
        <View style={styles.line} />
      </View>
      <View style={styles.entryContent}>
        <View style={styles.entryHeader}>
          <Text style={styles.timestamp}>
            {formatTimestamp(touchpoint.timestamp)}
          </Text>
          <View style={styles.sourceBadge}>
            <Text style={styles.sourceText}>
              {SOURCE_LABELS[touchpoint.source] ?? touchpoint.source}
            </Text>
          </View>
        </View>
        {touchpoint.note ? (
          <Text style={styles.note}>{touchpoint.note}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function TouchpointTimeline({
  touchpoints,
  onLongPress,
}: TouchpointTimelineProps) {
  if (touchpoints.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>No touchpoints recorded</Text>
        <Text style={styles.emptyHint}>
          Every interaction will be logged here
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.timeline} dataSet={{ component: "TouchpointTimeline" }}>
      {touchpoints.map((tp) => (
        <TouchpointEntry key={tp.id} touchpoint={tp} onLongPress={onLongPress} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: {
    paddingLeft: 4,
  },
  entry: {
    flexDirection: "row",
    marginBottom: 0,
  },
  dotColumn: {
    alignItems: "center",
    width: 20,
    marginRight: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.tint,
    marginTop: 5,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.light.border,
    marginTop: 2,
  },
  entryContent: {
    flex: 1,
    paddingBottom: 16,
  },
  entryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  sourceBadge: {
    marginLeft: 8,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  sourceText: {
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  note: {
    fontSize: 14,
    color: Colors.light.text,
    marginTop: 2,
    lineHeight: 20,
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
    textAlign: "center",
  },
});
