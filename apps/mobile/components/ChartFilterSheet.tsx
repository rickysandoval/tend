/**
 * ChartFilterSheet — bottom sheet to choose which life areas appear in the chart.
 *
 * One row per life area: name + color accent + toggle (on = included, off = excluded).
 * Toggles update parent state immediately; chart updates when toggles change.
 * Closing sheet keeps selection (session-only; resets on app restart).
 */

import { View, Text, Pressable, ScrollView, StyleSheet, Switch, Dimensions } from "react-native";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { LifeAreaGroup } from "@/lib/life-areas";
import { BottomSheet } from "@/components/BottomSheet";

interface ChartFilterSheetProps {
  visible: boolean;
  onClose: () => void;
  areas: LifeAreaGroup[];
  /** Set of area keys (id ?? name) that are excluded from the chart. */
  excludedIds: Set<string>;
  onToggle: (areaKey: string, included: boolean) => void;
}

export function ChartFilterSheet({
  visible,
  onClose,
  areas,
  excludedIds,
  onToggle,
}: ChartFilterSheetProps) {
  const scrollMaxHeight = Dimensions.get("window").height * 0.5;

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <ScrollView
        style={[styles.scroll, { maxHeight: scrollMaxHeight }]}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {areas.length === 0 ? (
          <Text style={styles.empty}>No life areas to filter</Text>
        ) : (
          areas.map((area) => {
            const key = area.id ?? area.name;
            const included = !excludedIds.has(key);
            return (
              <Pressable
                key={key}
                style={styles.row}
                onPress={() => onToggle(key, !included)}
              >
                <View style={[styles.swatch, { backgroundColor: area.color.accent }]} />
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {area.name}
                </Text>
                <Switch
                  value={included}
                  onValueChange={(value) => onToggle(key, value)}
                  trackColor={{
                    false: Colors.light.border,
                    true: Colors.light.border,
                  }}
                  thumbColor={Colors.light.textMuted}
                />
              </Pressable>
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
  empty: {
    ...Typography.body,
    color: Colors.light.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  rowLabel: {
    ...Typography.body,
    color: Colors.light.text,
    flex: 1,
  },
});
