/**
 * Reusable loading, error, and empty state views.
 * Calm, non-punitive language throughout.
 */

import { View, Text, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import Colors from "@/constants/Colors";

// --- Loading ---

export function LoadingView({ message = "Loading…" }: { message?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Colors.light.tint} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

// --- Error ---

interface ErrorViewProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorView({
  message = "Something went wrong",
  onRetry,
}: ErrorViewProps) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? (
        <Pressable
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.retryButtonPressed,
          ]}
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// --- Empty state ---

interface EmptyViewProps {
  title: string;
  hint?: string;
}

export function EmptyView({ title, hint }: EmptyViewProps) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>{title}</Text>
      {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: Colors.light.textSecondary,
  },
  errorText: {
    fontSize: 16,
    color: Colors.light.text,
    textAlign: "center",
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonPressed: {
    opacity: 0.7,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: "center",
  },
});
