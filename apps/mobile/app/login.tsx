/**
 * Login screen for the Tend app.
 *
 * Calm design with a single "Sign in with Google" button.
 * Shown when no active session exists.
 */

import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

export default function LoginScreen() {
  const { signIn, session, isLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && session) {
      router.replace("/");
    }
  }, [isLoading, session, router]);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    try {
      await signIn();
    } catch (err) {
      // Log the full error for debugging, but show a generic message to the user
      // to avoid leaking internal URLs, token details, or OAuth config.
      if (__DEV__) {
        console.error("[login] Sign-in error:", err);
      }
      const msg =
        err instanceof Error && err.message.includes("cancelled")
          ? "Sign-in was cancelled."
          : "Unable to sign in. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <View style={styles.content}>
          {/* App identity */}
          <View style={styles.header}>
            <Text style={styles.appName}>Tend</Text>
            <Text style={styles.tagline}>
              Gently stay connected{"\n"}to the things that matter.
            </Text>
          </View>

          {/* Sign in area */}
          <View style={styles.authArea}>
            <Pressable
              style={({ pressed }) => [
                styles.signInButton,
                pressed && styles.signInButtonPressed,
                loading && styles.signInButtonDisabled,
              ]}
              onPress={handleSignIn}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.signInButtonText}>
                  Sign in with Google
                </Text>
              )}
            </Pressable>

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={handleSignIn}>
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Footer */}
          <Text style={styles.footerText}>
            Your data stays private.{"\n"}Only you can see your activities.
          </Text>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.screenPadding,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.xxxl * 2,
  },
  appName: {
    ...Typography.hero,
    fontSize: 48,
    lineHeight: 56,
    color: Colors.light.text,
    marginBottom: Spacing.md,
  },
  tagline: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 26,
  },
  authArea: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    marginBottom: Spacing.xxxl * 2,
  },
  signInButton: {
    backgroundColor: Colors.light.tint,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xxl,
    borderRadius: Spacing.cardRadius,
    width: "100%",
    alignItems: "center",
  },
  signInButtonPressed: {
    opacity: 0.85,
  },
  signInButtonDisabled: {
    opacity: 0.6,
  },
  signInButtonText: {
    ...Typography.bodyEmphasis,
    color: "#ffffff",
  },
  errorContainer: {
    marginTop: Spacing.lg,
    alignItems: "center",
  },
  errorText: {
    ...Typography.caption,
    color: Colors.light.danger,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  retryText: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "600",
  },
  footerText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
