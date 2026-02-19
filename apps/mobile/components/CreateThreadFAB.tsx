/**
 * Floating Action Button for creating new threads.
 *
 * Positioned bottom-right, visible on both Overview and Shelf tabs.
 * Tapping opens the CreateThreadSheet modal.
 */

import { useState, useCallback } from "react";
import { Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { CreateThreadSheet } from "./CreateThreadSheet";

export function CreateThreadFAB() {
  const [sheetVisible, setSheetVisible] = useState(false);

  const handleOpen = useCallback(() => setSheetVisible(true), []);
  const handleClose = useCallback(() => setSheetVisible(false), []);

  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.fab,
          pressed && styles.fabPressed,
        ]}
        onPress={handleOpen}
        accessibilityLabel="Create new thread"
        accessibilityRole="button"
        dataSet={{ component: "CreateThreadFAB" }}
      >
        <FontAwesome name="plus" size={22} color="#ffffff" />
      </Pressable>

      <CreateThreadSheet visible={sheetVisible} onClose={handleClose} />
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 100,
  },
  fabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.95 }],
  },
});
