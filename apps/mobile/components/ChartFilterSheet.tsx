/**
 * ChartFilterSheet — bottom sheet to choose which life areas appear in the chart.
 *
 * One row per life area: name + color accent + toggle (on = included, off = excluded).
 * Toggles update parent state immediately; chart updates when toggles change.
 * Closing sheet keeps selection (session-only; resets on app restart).
 */

import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Platform,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import type { LifeAreaGroup } from "@/lib/life-areas";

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
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, Platform.OS === "web" && styles.sheetWeb]}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Show in chart</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <FontAwesome
                name="times"
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          </View>
          {areas.length === 0 ? (
            <Text style={styles.empty}>No life areas to filter</Text>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {areas.map((area) => {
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
                        true: Colors.light.tint,
                      }}
                      thumbColor={Colors.light.surface}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    padding: Spacing.lg,
    maxHeight: "70%",
  },
  sheetWeb: {
    maxHeight: "50%",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  empty: {
    ...Typography.body,
    color: Colors.light.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  scroll: {
    maxHeight: 300,
  },
  scrollContent: {
    paddingBottom: Spacing.lg,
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
