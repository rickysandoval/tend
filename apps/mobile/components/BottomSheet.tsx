/**
 * BottomSheet — shared slide-up sheet for forms and action menus.
 *
 * Aligns with docs/SlideUpSheet-ideal-pattern.md:
 * - No X button; user dismisses by tapping backdrop (backdrop tap = save then close, or cancel when sheet uses Save/Cancel).
 * - Title: omit in most cases; use only when needed for disambiguation (string or ReactNode).
 * - Scroll: not provided by BottomSheet. Each sheet must wrap its content in ScrollView (with an appropriate max height) as needed.
 * - Actions: not a prop. Sheets that need Cancel/Save put a SheetActionsRow as the last child (see SlideUpSheet-ideal-pattern §6).
 * - Always keyboard-avoiding.
 *
 * See docs/BottomSheet-component-plan.md for API and migration notes.
 */

import type { ReactNode } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /**
   * Header content. Omit in most cases (pattern: no title; context is enough).
   * When set: header row with section-header typography (string) or custom ReactNode. No close button; dismiss via backdrop tap.
   */
  title?: string | ReactNode;
  children: ReactNode;
}

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const hasHeader = title != null;

  const sheetContent = (
    <View style={styles.sheet}>
      {hasHeader ? (
        <View style={styles.headerRow}>
          {typeof title === "string" ? (
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
          ) : (
            title
          )}
        </View>
      ) : null}

      <View style={styles.body}>{children}</View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardAvoid}
        >
          {sheetContent}
        </KeyboardAvoidingView>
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
  keyboardAvoid: {
    alignSelf: "stretch",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Spacing.lg,
    borderTopRightRadius: Spacing.lg,
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerRow: {
    marginBottom: Spacing.md,
  },
  titleText: {
    ...Typography.sectionHeader,
    color: Colors.light.text,
  },
  body: {
    flexGrow: 0,
  },
});
