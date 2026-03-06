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
  TextInput,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth";
import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";

export default function LoginScreen() {
  const { signIn, signInWithPassword, signUp, session, isLoading } =
    useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loadingAction, setLoadingAction] = useState<
    "google" | "password" | null
  >(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && session) {
      router.replace("/");
    }
  }, [isLoading, session, router]);

  async function handleSignIn() {
    setLoadingAction("google");
    setError(null);
    setInfo(null);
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
      setLoadingAction(null);
    }
  }

  async function handlePasswordSignIn() {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();
    if (!normalizedEmail || !normalizedPassword) {
      setError("Enter both email and password.");
      return;
    }

    setLoadingAction("password");
    setError(null);
    setInfo(null);
    try {
      await signInWithPassword(normalizedEmail, normalizedPassword);
    } catch (err) {
      if (__DEV__) {
        console.error("[login] Password sign-in error:", err);
      }
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSignUp() {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();
    if (!normalizedEmail || !normalizedPassword) {
      setError("Enter both email and password.");
      return;
    }
    if (normalizedPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoadingAction("password");
    setError(null);
    setInfo(null);
    try {
      await signUp(normalizedEmail, normalizedPassword);
      setInfo("Check your email to confirm your account, then sign in.");
      setMode("signin");
      setPassword("");
    } catch (err) {
      if (__DEV__) {
        console.error("[login] Sign-up error:", err);
      }
      setError("Couldn't create account. The email may already be in use.");
    } finally {
      setLoadingAction(null);
    }
  }

  function handleModeToggle() {
    setMode((m) => (m === "signin" ? "signup" : "signin"));
    setError(null);
    setInfo(null);
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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
                loadingAction !== null && styles.signInButtonDisabled,
              ]}
              onPress={handleSignIn}
              disabled={loadingAction !== null}
            >
              {loadingAction === "google" ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.signInButtonText}>
                  Sign in with Google
                </Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.otpContainer}>
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={Colors.light.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={loadingAction === null}
              />
              <TextInput
                style={styles.textInput}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={Colors.light.textMuted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={loadingAction === null}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.signInButtonPressed,
                  loadingAction !== null && styles.signInButtonDisabled,
                ]}
                onPress={mode === "signin" ? handlePasswordSignIn : handleSignUp}
                disabled={loadingAction !== null}
              >
                {loadingAction === "password" ? (
                  <ActivityIndicator size="small" color={Colors.light.tint} />
                ) : (
                  <Text style={styles.secondaryButtonText}>
                    {mode === "signin" ? "Sign in with email" : "Create account"}
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.modeSwitchBtn}
                onPress={handleModeToggle}
                disabled={loadingAction !== null}
              >
                <Text style={styles.modeSwitchText}>
                  {mode === "signin"
                    ? "Don't have an account? Sign up"
                    : "Already have an account? Sign in"}
                </Text>
              </Pressable>
            </View>

            {info && (
              <View style={styles.errorContainer}>
                <Text style={styles.infoText}>{info}</Text>
              </View>
            )}

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>

          {/* Footer */}
          <Text style={styles.footerText}>
            Your data stays private.{"\n"}Only you can see your threads.
          </Text>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: Spacing.xl,
  },
  content: {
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
  dividerRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.light.border,
  },
  dividerText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginHorizontal: Spacing.md,
  },
  otpContainer: {
    width: "100%",
    gap: Spacing.sm,
  },
  textInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.cardRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.light.tint,
    borderRadius: Spacing.cardRadius,
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
  secondaryButtonText: {
    ...Typography.bodyEmphasis,
    color: Colors.light.tint,
  },
  modeSwitchBtn: {
    alignItems: "center",
    paddingVertical: Spacing.xs,
  },
  modeSwitchText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  resendBtn: {
    alignItems: "center",
    paddingVertical: Spacing.xs,
  },
  resendText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  errorContainer: {
    marginTop: Spacing.lg,
    alignItems: "center",
  },
  infoText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  errorText: {
    ...Typography.caption,
    color: Colors.light.danger,
    textAlign: "center",
  },
  footerText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
