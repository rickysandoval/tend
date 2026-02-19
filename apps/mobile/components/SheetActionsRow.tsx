/**
 * SheetActionsRow — fixed row for Cancel / Save / Remove at the bottom of a sheet.
 *
 * Use as the last child of BottomSheet children when the sheet has Save/Cancel (or similar).
 * Matches the layout and styling from docs/SlideUpSheet-ideal-pattern.md §6.
 */

import type { ReactNode } from "react";
import { View, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";

export interface SheetActionsRowProps {
  children: ReactNode;
}

export function SheetActionsRow({ children }: SheetActionsRowProps) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: Spacing.sm,
    paddingTop: Spacing.lg,
    marginTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
    flexShrink: 0,
  },
});
