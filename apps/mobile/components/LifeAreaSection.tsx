/**
 * LifeAreaSection — a collapsible section header + activity cards for one life area.
 *
 * Features:
 *   - Colored accent header with area name and activity count
 *   - Expand/collapse toggle (session-persisted via parent state)
 *   - Quiet areas (all activities gently inactive) get softer visual treatment
 *   - Gently inactive activities within a section are rendered dimmed
 *   - MVA prompt for the most overdue activity in each area
 *
 * Usage:
 *   <LifeAreaSection
 *     area={area}
 *     expanded={expanded}
 *     onToggle={handleToggle}
 *     onQuickTouch={handleMvaTouch}
 *     onDismiss={handleDismiss}
 *     dismissedIds={dismissedIds}
 *     isMutating={isMutating}
 *   />
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { isGentlyInactive, formatLastTouched } from "@/lib/activity-helpers";
import { ActivityCard } from "./ActivityCard";
import { MvaPromptCard } from "./MvaPromptCard";
import type { LifeAreaGroup } from "@/lib/life-areas";

interface LifeAreaSectionProps {
  area: LifeAreaGroup;
  expanded: boolean;
  onToggle: () => void;
  /** Navigate to life area detail page (if area has a backend ID) */
  onNavigate?: (lifeAreaId: string) => void;
  /** Quick Touch MVA callback */
  onQuickTouch: (activityId: string, note: string | undefined) => void;
  /** Dismiss MVA prompt callback */
  onDismiss: (activityId: string) => void;
  /** Set of dismissed activity IDs */
  dismissedIds: Set<string>;
  /** Whether a touchpoint mutation is in flight */
  isMutating?: boolean;
}

export function LifeAreaSection({
  area,
  expanded,
  onToggle,
  onNavigate,
  onQuickTouch,
  onDismiss,
  dismissedIds,
  isMutating,
}: LifeAreaSectionProps) {
  const now = new Date();

  // Determine which activities are gently inactive
  const inactiveCount = area.activities.filter((a) =>
    isGentlyInactive(a, now)
  ).length;
  const isQuietArea = inactiveCount === area.activityCount;

  // Format last touched for the header — only show actual touch recency
  // (creating an activity doesn't count as "touching" it)
  const mostRecentTouch = area.activities.reduce<string | undefined>(
    (latest, a) => {
      if (!a.lastTouchedAt) return latest;
      if (!latest || a.lastTouchedAt > latest) return a.lastTouchedAt;
      return latest;
    },
    undefined,
  );
  const areaLastTouched = mostRecentTouch
    ? formatLastTouched(mostRecentTouch)
    : undefined;

  // Build line 2: "N activities" + optional "· M quiet"
  const line2Parts: string[] = [
    `${area.activityCount} ${area.activityCount === 1 ? "activity" : "activities"}`,
  ];
  if (inactiveCount > 0) {
    line2Parts.push(`${inactiveCount} quiet`);
  }
  const line2 = line2Parts.join(" · ");

  return (
    <View style={[styles.container, isQuietArea && styles.containerQuiet]} dataSet={{ component: "LifeAreaSection", area: area.name }}>
      {/* ─── Section Header ─────────────────────────── */}
      <Pressable
        style={styles.header}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${expanded ? "Collapse" : "Expand"} ${area.name} section`}
        accessibilityState={{ expanded }}
      >
        <View
          style={[
            styles.accentStrip,
            { backgroundColor: area.color.accent },
          ]}
        />

        <View style={styles.headerContent}>
          {/* Line 1: Name + recency (left) | count + chevron (right) */}
          <View style={styles.headerTopRow}>
            <View style={styles.headerLeft}>
              {onNavigate && area.id ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    onNavigate(area.id!);
                  }}
                  accessibilityRole="link"
                  accessibilityLabel={`View ${area.name} life area`}
                  hitSlop={4}
                >
                  <Text
                    style={[
                      styles.areaName,
                      styles.areaNameLink,
                      isQuietArea && styles.areaNameQuiet,
                    ]}
                    numberOfLines={1}
                  >
                    {area.name}
                  </Text>
                </Pressable>
              ) : (
                <Text
                  style={[
                    styles.areaName,
                    isQuietArea && styles.areaNameQuiet,
                  ]}
                  numberOfLines={1}
                >
                  {area.name}
                </Text>
              )}
              {areaLastTouched ? (
                <Text style={styles.recencyLabel}> · {areaLastTouched}</Text>
              ) : null}
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.countBadge}>{area.activityCount}</Text>
              <FontAwesome
                name={expanded ? "chevron-down" : "chevron-right"}
                size={12}
                color={Colors.light.textMuted}
              />
            </View>
          </View>

          {/* Line 2: "N activities · M quiet" */}
          <Text style={styles.headerMeta}>{line2}</Text>
        </View>
      </Pressable>

      {/* ─── Activity Cards ──────────────────────────── */}
      {expanded ? (
        <View style={styles.cardList}>
          {area.activities.map((activity) => {
            const inactive = isGentlyInactive(activity, now);
            const isDismissed = dismissedIds.has(activity.id);

            // Show MVA prompt for gently inactive, non-dismissed activities
            if (inactive && !isDismissed) {
              return (
                <MvaPromptCard
                  key={activity.id}
                  activity={activity}
                  onQuickTouch={onQuickTouch}
                  onDismiss={onDismiss}
                  isMutating={isMutating}
                />
              );
            }

            // Regular card (recently active, or dismissed inactive)
            return (
              <ActivityCard
                key={activity.id}
                activity={activity}
                showCategory={false}
                dimmed={inactive && isDismissed}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
    borderRadius: Spacing.cardRadius,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: "hidden",
  },
  containerQuiet: {
    opacity: 0.85,
    borderColor: Colors.light.borderLight,
  },

  // ─── Header ────────────────────────────────────
  header: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  accentStrip: {
    width: 4,
  },
  headerContent: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "baseline",
    flex: 1,
    marginRight: Spacing.sm,
  },
  areaName: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flexShrink: 1,
  },
  areaNameLink: {
    textDecorationLine: "underline",
    textDecorationStyle: "dotted",
  },
  recencyLabel: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    flexShrink: 0,
  },
  areaNameQuiet: {
    color: Colors.light.textSecondary,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  countBadge: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
  },
  headerMeta: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: 2,
  },

  // ─── Card List ─────────────────────────────────
  cardList: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
});
