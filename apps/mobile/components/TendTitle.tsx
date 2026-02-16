/**
 * TendTitle — "Tend" wordmark with each letter in a life area accent color.
 * Used in the header for Overview and Shelf tabs.
 */

import { Text, View, StyleSheet } from "react-native";

import { Typography } from "@/constants/Typography";
import { LifeAreaColors } from "@/constants/Colors";

const LETTER_COLORS = [
  LifeAreaColors[1].accent, // T — rose
  LifeAreaColors[2].accent, // e — ocean
  LifeAreaColors[4].accent, // n — lavender
  LifeAreaColors[6].accent, // d — teal
] as const;

export function TendTitle() {
  return (
    <View
      style={styles.container}
      accessibilityRole="header"
      accessibilityLabel="Tend"
    >
      {"Tend".split("").map((letter, i) => (
        <Text key={i} style={[styles.letter, { color: LETTER_COLORS[i] }]}>
          {letter}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  letter: {
    ...Typography.title,
  },
});
