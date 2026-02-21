/**
 * ObjectivesFilterSheet — filter which threads (and thus objectives) are shown.
 *
 * - Check all / Uncheck all at top
 * - Multi-tiered: life areas with threads as sublist. Toggling life area toggles all its threads.
 * - Persistence is handled by the parent (excluded thread IDs); this sheet is controlled.
 */

import { useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Dimensions,
} from "react-native";
import type { LifeAreaGroup } from "@/lib/life-areas";
import { BottomSheet } from "@/components/BottomSheet";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface ObjectivesFilterSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Life area groups where each group's threads are only those with open objectives. */
  areas: LifeAreaGroup[];
  /** Thread IDs to exclude from the objectives list (included = not in set). */
  excludedThreadIds: Set<string>;
  /** Called when the user toggles one or more threads. Parent should update state and persist. */
  onExcludedChange: (nextExcluded: Set<string>) => void;
}

export function ObjectivesFilterSheet({
  visible,
  onClose,
  areas,
  excludedThreadIds,
  onExcludedChange,
}: ObjectivesFilterSheetProps) {
  const allThreadIds = useMemo(
    () => areas.flatMap((a) => a.threads.map((t) => t.id)),
    [areas]
  );

  const allIncluded = allThreadIds.length === 0 || allThreadIds.every((id) => !excludedThreadIds.has(id));
  const allExcluded = allThreadIds.length > 0 && allThreadIds.every((id) => excludedThreadIds.has(id));

  const handleCheckAll = () => {
    onExcludedChange(new Set());
  };

  const handleUncheckAll = () => {
    onExcludedChange(new Set(allThreadIds));
  };

  const handleToggleThread = (threadId: string, included: boolean) => {
    const next = new Set(excludedThreadIds);
    if (included) {
      next.delete(threadId);
    } else {
      next.add(threadId);
    }
    onExcludedChange(next);
  };

  const handleToggleArea = (area: LifeAreaGroup) => {
    const areaThreadIds = area.threads.map((t) => t.id);
    const areaAllExcluded = areaThreadIds.length > 0 && areaThreadIds.every((id) => excludedThreadIds.has(id));
    const next = new Set(excludedThreadIds);
    if (areaAllExcluded) {
      areaThreadIds.forEach((id) => next.delete(id));
    } else {
      areaThreadIds.forEach((id) => next.add(id));
    }
    onExcludedChange(next);
  };

  const scrollMaxHeight = Dimensions.get("window").height * 0.6;

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <ScrollView
        style={[styles.scroll, { maxHeight: scrollMaxHeight }]}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.checkAllRow}>
          <Pressable
            style={styles.checkAllButton}
            onPress={handleCheckAll}
            accessibilityRole="button"
            accessibilityLabel="Include all threads"
          >
            <Text style={styles.checkAllText}>Check all</Text>
          </Pressable>
          <Pressable
            style={styles.checkAllButton}
            onPress={handleUncheckAll}
            accessibilityRole="button"
            accessibilityLabel="Exclude all threads"
          >
            <Text style={styles.checkAllText}>Uncheck all</Text>
          </Pressable>
        </View>

        {areas.length === 0 ? (
          <Text style={styles.empty}>No threads with objectives to filter</Text>
        ) : (
          areas.map((area) => {
            const areaKey = area.id ?? area.name;
            const areaThreadIds = area.threads.map((t) => t.id);
            const areaAllIncluded =
              areaThreadIds.length === 0 ||
              areaThreadIds.every((id) => !excludedThreadIds.has(id));
            return (
              <View key={areaKey} style={styles.areaBlock}>
                <Pressable
                  style={styles.areaRow}
                  onPress={() => handleToggleArea(area)}
                >
                  <View style={[styles.swatch, { backgroundColor: area.color.accent }]} />
                  <Text style={styles.areaLabel} numberOfLines={1}>
                    {area.name}
                  </Text>
                  <Switch
                    value={areaAllIncluded}
                    onValueChange={() => handleToggleArea(area)}
                    trackColor={{
                      false: Colors.light.border,
                      true: Colors.light.border,
                    }}
                    thumbColor={Colors.light.textMuted}
                  />
                </Pressable>
                {area.threads.map((thread) => {
                  const included = !excludedThreadIds.has(thread.id);
                  return (
                    <Pressable
                      key={thread.id}
                      style={styles.threadRow}
                      onPress={() => handleToggleThread(thread.id, !included)}
                    >
                      <Text style={styles.threadLabel} numberOfLines={1}>
                        {thread.name}
                      </Text>
                      <Switch
                        value={included}
                        onValueChange={(value) => handleToggleThread(thread.id, value)}
                        trackColor={{
                          false: Colors.light.border,
                          true: Colors.light.border,
                        }}
                        thumbColor={Colors.light.textMuted}
                      />
                    </Pressable>
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.md,
  },
  checkAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
  },
  checkAllButton: {
    paddingVertical: Spacing.xs,
  },
  checkAllText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
  empty: {
    ...Typography.body,
    color: Colors.light.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  areaBlock: {
    marginBottom: Spacing.md,
  },
  areaRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.xl,
    gap: Spacing.sm,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  areaLabel: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
    flex: 1,
  },
  threadRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingLeft: Spacing.lg + 12 + Spacing.sm,
    paddingRight: Spacing.xs,
    gap: Spacing.sm,
  },
  threadLabel: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    flex: 1,
  },
});
