import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs, useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { TendTitle } from "@/components/TendTitle";

function TabBarIcon(props: {
  name: ComponentProps<typeof FontAwesome>["name"];
  color: string;
}) {
  return <FontAwesome size={24} style={{ marginBottom: -2 }} {...props} />;
}

function SettingsButton() {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push("/settings")}
      style={({ pressed }) => [
        headerStyles.headerButton,
        pressed && headerStyles.headerButtonPressed,
      ]}
      accessibilityLabel="Settings"
      accessibilityRole="button"
    >
      <FontAwesome
        name="gear"
        size={22}
        color={Colors.light.textSecondary}
      />
    </Pressable>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.light.tint,
        tabBarInactiveTintColor: Colors.light.tabIconDefault,
        tabBarStyle: {
          borderTopColor: Colors.light.border,
        },
        headerStyle: {
          backgroundColor: Colors.light.surface,
        },
        headerTitleStyle: {
          fontWeight: "600",
          color: Colors.light.text,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Overview",
          headerTitle: () => <TendTitle />,
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          tabBarLabel: "Overview",
          headerRight: () => <SettingsButton />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: "Review",
          headerTitle: () => <TendTitle />,
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="calendar" color={color} />
          ),
          tabBarLabel: "Review",
        }}
      />
      <Tabs.Screen
        name="shelf"
        options={{
          title: "Shelf / Ideas",
          headerTitle: () => <TendTitle />,
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="lightbulb-o" color={color} />
          ),
          tabBarLabel: "Shelf",
        }}
      />
    </Tabs>
  );
}

const headerStyles = StyleSheet.create({
  headerButton: {
    marginRight: Spacing.lg,
    padding: Spacing.sm,
  },
  headerButtonPressed: {
    opacity: 0.5,
  },
});
