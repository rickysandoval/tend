/**
 * MutationErrorBanner — inline error display for failed mutations.
 *
 * Shows a non-blocking banner with the error message and a retry button.
 * Disappears when dismissed or when the mutation succeeds.
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import Colors from "@/constants/Colors";

interface MutationErrorBannerProps {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function MutationErrorBanner({
  message,
  onRetry,
  onDismiss,
}: MutationErrorBannerProps) {
  return (
    <View style={styles.banner} dataSet={{ component: "MutationErrorBanner" }}>
      <Text style={styles.message} numberOfLines={2}>
        {message}
      </Text>
      <View style={styles.actions}>
        {onRetry ? (
          <Pressable style={styles.retryBtn} onPress={onRetry}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}
        {onDismiss ? (
          <Pressable style={styles.dismissBtn} onPress={onDismiss}>
            <Text style={styles.dismissText}>✕</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  message: {
    flex: 1,
    fontSize: 14,
    color: "#991b1b",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    gap: 8,
  },
  retryBtn: {
    backgroundColor: "#dc2626",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  dismissBtn: {
    padding: 4,
  },
  dismissText: {
    fontSize: 16,
    color: "#991b1b",
  },
});
