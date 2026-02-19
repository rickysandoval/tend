/**
 * Palette preview screen — displays all LifeAreaColors for reference.
 * Reachable at /palette only; no in-app links. For design review and QA.
 */

import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Stack } from "expo-router";
import { LifeAreaColors } from "@/constants/Colors";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

export default function PaletteScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Life Area Palette" }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.intro}>
          All {LifeAreaColors.length} palette colors (ordered for assignment).
        </Text>
        {LifeAreaColors.map((color, index) => (
          <View key={color.name} style={styles.row}>
            <View
              style={[styles.swatch, { backgroundColor: color.accent }]}
            />
            <View
              style={[styles.tintSwatch, { backgroundColor: color.tint }]}
            />
            <View style={styles.label}>
              <Text style={styles.name}>
                {index + 1}. {color.name}
              </Text>
              <Text style={styles.hex}>{color.accent}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
  },
  intro: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  tintSwatch: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  label: {
    flex: 1,
  },
  name: {
    ...Typography.bodyEmphasis,
    color: Colors.light.text,
  },
  hex: {
    ...Typography.metadata,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
});
