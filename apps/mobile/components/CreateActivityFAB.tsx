/**
 * Floating Action Button for creating new activities.
 *
 * Positioned bottom-right, visible on both Overview and Shelf tabs.
 * Tapping opens the CreateActivitySheet modal.
 */

import { useState, useCallback } from "react";
import { Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";

import Colors from "@/constants/Colors";
import { CreateActivitySheet } from "./CreateActivitySheet";

export function CreateActivityFAB() {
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
        accessibilityLabel="Create new activity"
        accessibilityRole="button"
        dataSet={{ component: "CreateActivityFAB" }}
      >
        <FontAwesome name="plus" size={22} color="#ffffff" />
      </Pressable>

      <CreateActivitySheet visible={sheetVisible} onClose={handleClose} />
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
