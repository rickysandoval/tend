import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { useAuth } from "@/contexts/auth";
import { useSupabaseAuth } from "@/app/_layout";

function TabBarIcon(props: {
  name: ComponentProps<typeof FontAwesome>["name"];
  color: string;
}) {
  return <FontAwesome size={24} style={{ marginBottom: -2 }} {...props} />;
}

function SignOutButton() {
  const { signOut } = useAuth();

  // Only show sign-out when using Supabase auth (dev-auth mode doesn't need it)
  if (!useSupabaseAuth) return null;

  return (
    <Pressable
      onPress={signOut}
      style={({ pressed }) => [
        headerStyles.signOutButton,
        pressed && headerStyles.signOutButtonPressed,
      ]}
      accessibilityLabel="Sign out"
      accessibilityRole="button"
    >
      <FontAwesome
        name="sign-out"
        size={20}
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
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          headerRight: () => <SignOutButton />,
        }}
      />
      <Tabs.Screen
        name="shelf"
        options={{
          title: "Shelf / Ideas",
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="lightbulb-o" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const headerStyles = StyleSheet.create({
  signOutButton: {
    marginRight: Spacing.lg,
    padding: Spacing.sm,
  },
  signOutButtonPressed: {
    opacity: 0.5,
  },
});
