/**
 * TouchpointTimeline — renders touchpoints in reverse-chronological order.
 *
 * Each entry shows:
 *  - Relative/absolute timestamp
 *  - Source badge (manual, quick touch, agent, fitbit)
 *  - Optional note
 *
 * Long-press on an entry opens the edit sheet (via `onLongPress` callback).
 */

import { useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { Touchpoint } from "@/lib/api/types";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface TouchpointTimelineProps {
  touchpoints: Touchpoint[];
  /** Called on long-press of a touchpoint entry */
  onLongPress?: (touchpoint: Touchpoint) => void;
  /** Called when user requests edit (web affordance, etc.) */
  onEdit?: (touchpoint: Touchpoint) => void;
  /** Optional dot color (e.g. life area accent); falls back to app tint when omitted */
  dotColor?: string;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  mva: "Quick touch",
  agent: "Agent",
  fitbit: "Fitbit",
  objective: "Objective",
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
  onEdit,
  dotColor,
}: {
  touchpoint: Touchpoint;
  onLongPress?: (touchpoint: Touchpoint) => void;
  onEdit?: (touchpoint: Touchpoint) => void;
  dotColor?: string;
}) {
  const canWebEdit = Platform.OS === "web" && Boolean(onEdit);
  const [rowHovered, setRowHovered] = useState(false);
  const [editHovered, setEditHovered] = useState(false);
  const hoverOutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showEdit = canWebEdit && (rowHovered || editHovered);

  return (
    <Pressable
      style={styles.entry}
      onLongPress={onLongPress ? () => onLongPress(touchpoint) : undefined}
      delayLongPress={400}
      accessibilityHint={onLongPress ? "Long press to edit" : undefined}
      onHoverIn={
        canWebEdit
          ? () => {
              if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
              setRowHovered(true);
            }
          : undefined
      }
      onHoverOut={
        canWebEdit
          ? () => {
              // Small delay prevents flicker when moving onto the pencil button.
              if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
              hoverOutTimer.current = setTimeout(() => setRowHovered(false), 50);
            }
          : undefined
      }
    >
      {() => (
        <>
          <View style={styles.dotColumn}>
            <View
              style={[
                styles.dot,
                { backgroundColor: dotColor ?? Colors.light.tint },
              ]}
            />
            <View style={styles.line} />
          </View>
          <View style={styles.entryContent}>
            <View style={styles.entryHeader}>
              <Text style={styles.timestamp}>
                {formatTimestamp(touchpoint.timestamp)}
              </Text>
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceText}>
                  {SOURCE_LABELS[touchpoint.source] ??
                  (touchpoint.source
                    ? touchpoint.source.charAt(0).toUpperCase() + touchpoint.source.slice(1)
                    : touchpoint.source)}
                </Text>
              </View>

              {canWebEdit ? (
                <Pressable
                  style={[
                    styles.webEditButton,
                    { opacity: showEdit ? 1 : 0 },
                  ]}
                  onPress={() => onEdit?.(touchpoint)}
                  onHoverIn={() => {
                    if (hoverOutTimer.current) clearTimeout(hoverOutTimer.current);
                    setEditHovered(true);
                  }}
                  onHoverOut={() => {
                    setEditHovered(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Edit touchpoint"
                  hitSlop={8}
                >
                  <FontAwesome
                    name="pencil"
                    size={12}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>
              ) : null}
            </View>
            {touchpoint.note ? (
              <Text style={styles.note}>{touchpoint.note}</Text>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
}

export function TouchpointTimeline({
  touchpoints,
  onLongPress,
  onEdit,
  dotColor,
}: TouchpointTimelineProps) {
  if (touchpoints.length === 0) {
    return (
      <View>
        <Text style={styles.emptyTouchpoints}>No touchpoints recorded</Text>
      </View>
    );
  }

  return (
    <View style={styles.timeline} dataSet={{ component: "TouchpointTimeline" }}>
      {touchpoints.map((tp) => (
        <TouchpointEntry
          key={tp.id}
          touchpoint={tp}
          onLongPress={onLongPress}
          onEdit={onEdit}
          dotColor={dotColor}
        />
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
  webEditButton: {
    marginLeft: "auto",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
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
  emptyTouchpoints: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.md,
    fontStyle: "italic",
  },
  emptyHint: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: "center",
  },
});
