import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View, Text, StyleSheet } from "react-native";

import { AppQueryProvider } from "@/hooks/query-client";
import { useDevAuth } from "@/hooks/use-dev-auth";
import Colors from "@/constants/Colors";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

function AppContent() {
  const { ready } = useDevAuth();

  if (!ready) {
    return (
      <View style={loadingStyles.container}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <Text style={loadingStyles.text}>Getting things ready…</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="activity/[id]"
          options={{
            title: "Activity",
            headerBackTitle: "Back",
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AppQueryProvider>
      <AppContent />
    </AppQueryProvider>
  );
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.background,
  },
  text: {
    marginTop: 12,
    fontSize: 15,
    color: Colors.light.textSecondary,
  },
});
