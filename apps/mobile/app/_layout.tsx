import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View, Text, StyleSheet } from "react-native";
import Constants from "expo-constants";

import { AppQueryProvider } from "@/hooks/query-client";
import { useDevAuth } from "@/hooks/use-dev-auth";
import { AuthProvider, useAuth } from "@/contexts/auth";
import { ActivityConfigProvider } from "@/contexts/activity-config";
import { FeedbackButton } from "@/components/FeedbackButton";
import { useFitbitAutoSync } from "@/hooks/use-fitbit-auto-sync";
import Colors from "@/constants/Colors";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

// ---------------------------------------------------------------------------
// Auth mode detection
// ---------------------------------------------------------------------------
// In dev, default to the fast dev-auth flow (local API test token).
// Set EXPO_PUBLIC_USE_SUPABASE_AUTH=true to test the real Supabase auth
// flow locally (requires EXPO_PUBLIC_SUPABASE_URL + ANON_KEY to be set).
// In production, always use Supabase auth.

const extra = Constants.expoConfig?.extra as
  | Record<string, string>
  | undefined;

export const useSupabaseAuth =
  !__DEV__ || extra?.useSupabaseAuth === "true";

if (__DEV__) {
  console.log("[auth-mode]", useSupabaseAuth ? "supabase" : "dev-auth", {
    extraValue: extra?.useSupabaseAuth,
  });
}

// ---------------------------------------------------------------------------
// Auth-aware navigation: redirect based on session state
// ---------------------------------------------------------------------------

function useProtectedRoute() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // still restoring session, don't navigate yet

    const onLoginScreen = segments[0] === "login";

    if (useSupabaseAuth && !session && !onLoginScreen) {
      // No session → go to login
      router.replace("/login");
    } else if (useSupabaseAuth && session && onLoginScreen) {
      // Has session but on login → go to main app
      router.replace("/");
    }
  }, [session, isLoading, segments, router]);

  return { isLoading };
}

// ---------------------------------------------------------------------------
// Dev mode: wait for dev auth before showing the app
// ---------------------------------------------------------------------------

function DevAuthGate({ children }: { children: React.ReactNode }) {
  const { ready } = useDevAuth();

  if (!ready) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Supabase mode: show loading while session is restoring,
// and don't render app content until auth state is resolved.
// This prevents query hooks from firing before auth is established.
// ---------------------------------------------------------------------------

function SupabaseAuthGate({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useAuth();
  const segments = useSegments();

  useProtectedRoute();

  // Still loading — show spinner
  if (isLoading) {
    return <LoadingScreen />;
  }

  // No session and not yet on login screen — block rendering while redirect fires
  const onLoginScreen = segments[0] === "login";
  if (!session && !onLoginScreen) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Loading screen
// ---------------------------------------------------------------------------

function LoadingScreen() {
  return (
    <View style={loadingStyles.container}>
      <ActivityIndicator size="large" color={Colors.light.tint} />
      <Text style={loadingStyles.text}>Getting things ready…</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Fitbit auto-sync — silent background sync on app open/foreground
// ---------------------------------------------------------------------------

function FitbitAutoSyncEffect() {
  useFitbitAutoSync();
  return null;
}

// ---------------------------------------------------------------------------
// Root layout
// ---------------------------------------------------------------------------

export default function RootLayout() {
  const AuthGate = useSupabaseAuth ? SupabaseAuthGate : DevAuthGate;

  const content = (
    <AppQueryProvider>
      <ActivityConfigProvider>
      <AuthGate>
        <StatusBar style="auto" />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="thread/[id]"
            options={{
              title: "Thread",
              headerBackTitle: "Back",
            }}
          />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen
            name="all-threads"
            options={{ title: "All Threads" }}
          />
          <Stack.Screen
            name="objectives"
            options={{ title: "Objectives" }}
          />
          <Stack.Screen
            name="life-area/[id]"
            options={{ title: "Life Area" }}
          />
          <Stack.Screen
            name="settings"
            options={{ title: "Settings" }}
          />
          <Stack.Screen
            name="fitbit-callback"
            options={{ title: "Fitbit", headerShown: false }}
          />
          <Stack.Screen
            name="palette"
            options={{ title: "Life Area Palette" }}
          />
          <Stack.Screen
            name="tune-v2"
            options={{ title: "Viz tuning" }}
          />
        </Stack>
        <FeedbackButton />
        <FitbitAutoSyncEffect />
      </AuthGate>
      </ActivityConfigProvider>
    </AppQueryProvider>
  );

  // In dev-auth mode, skip AuthProvider entirely — the Supabase client
  // session restore can interfere with the dev-auth token.
  if (!useSupabaseAuth) {
    return content;
  }

  return <AuthProvider>{content}</AuthProvider>;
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
