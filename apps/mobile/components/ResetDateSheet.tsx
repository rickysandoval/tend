import { useState, useEffect } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import { BottomSheet } from "@/components/BottomSheet";
import { SheetActionsRow } from "@/components/SheetActionsRow";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

interface ResetDateSheetProps {
  visible: boolean;
  onClose: () => void;
  currentDate: string | null;
  onSave: (date: string) => void;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDisplay(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ResetDateSheet({ visible, onClose, currentDate, onSave }: ResetDateSheetProps) {
  const [selected, setSelected] = useState(currentDate ?? todayStr());

  useEffect(() => {
    if (visible) {
      setSelected(currentDate ?? todayStr());
    }
  }, [visible, currentDate]);

  const isToday = selected === todayStr();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Activity Baseline">
      <Text style={styles.hint}>
        Threads not touched since this date will appear as needing attention.
        Your full history is preserved.
      </Text>

      <View style={styles.picker}>
        <Pressable
          style={styles.arrow}
          onPress={() => setSelected((d) => addDays(d, -1))}
          accessibilityLabel="Previous day"
        >
          <FontAwesome name="chevron-left" size={16} color={Colors.light.tint} />
        </Pressable>

        <View style={styles.dateBox}>
          <Text style={styles.dateText}>{formatDisplay(selected)}</Text>
        </View>

        <Pressable
          style={[styles.arrow, isToday && styles.arrowDisabled]}
          onPress={() => { if (!isToday) setSelected((d) => addDays(d, 1)); }}
          accessibilityLabel="Next day"
          disabled={isToday}
        >
          <FontAwesome
            name="chevron-right"
            size={16}
            color={isToday ? Colors.light.textMuted : Colors.light.tint}
          />
        </Pressable>
      </View>

      {!isToday ? (
        <Pressable style={styles.todayButton} onPress={() => setSelected(todayStr())}>
          <Text style={styles.todayText}>Jump to today</Text>
        </Pressable>
      ) : null}

      <SheetActionsRow>
        <Pressable style={styles.cancelButton} onPress={onClose}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          style={styles.saveButton}
          onPress={() => { onSave(selected); onClose(); }}
        >
          <Text style={styles.saveText}>Set date</Text>
        </Pressable>
      </SheetActionsRow>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  hint: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginBottom: Spacing.xl,
    lineHeight: 18,
  },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.background,
    borderRadius: Spacing.cardRadius,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  arrow: {
    padding: Spacing.sm,
  },
  arrowDisabled: {
    opacity: 0.3,
  },
  dateBox: {
    flex: 1,
    alignItems: "center",
  },
  dateText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
  },
  todayButton: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  todayText: {
    ...Typography.caption,
    color: Colors.light.tint,
  },
  cancelButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  cancelText: {
    ...Typography.body,
    color: Colors.light.textMuted,
  },
  saveButton: {
    backgroundColor: Colors.light.tint,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: Spacing.badgeRadius,
  },
  saveText: {
    ...Typography.bodyEmphasis,
    color: "#ffffff",
  },
});
