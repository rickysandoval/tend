/**
 * Fitbit OAuth callback — handles redirect from Fitbit after user authorizes.
 * Exchanges the code for tokens via the API, then redirects to Settings.
 * Fixes 404 when the app is opened at /fitbit-callback?code=...&state=...
 */

import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { submitFitbitCallback } from "@/lib/api/fitbit";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

export default function FitbitCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
  }>();
  const [status, setStatus] = useState<"exchanging" | "done" | "error">(
    "exchanging"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const code = params.code;
    const state = params.state;

    if (!code || !state) {
      setStatus("error");
      setErrorMessage("Missing code or state from Fitbit.");
      return;
    }

    let cancelled = false;
    const platform = Platform.OS === "web" ? "web" : "native";

    (async () => {
      try {
        await submitFitbitCallback(code, state, platform);
        if (!cancelled) {
          setStatus("done");
          router.replace("/settings");
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setErrorMessage(
            err instanceof Error ? err.message : "Couldn't connect Fitbit."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params.code, params.state, router]);

  if (status === "error") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Fitbit connection failed</Text>
        <Text style={styles.message}>{errorMessage}</Text>
        <Pressable
          style={styles.button}
          onPress={() => router.replace("/settings")}
        >
          <Text style={styles.buttonText}>Back to Settings</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.light.tint} />
      <Text style={styles.message}>Connecting Fitbit…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
    backgroundColor: Colors.light.background,
  },
  title: {
    ...Typography.title,
    color: Colors.light.text,
    marginBottom: Spacing.sm,
  },
  message: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  button: {
    marginTop: Spacing.xl,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.light.tint,
    borderRadius: 8,
  },
  buttonText: {
    ...Typography.body,
    fontWeight: "600",
    color: "#fff",
  },
});
