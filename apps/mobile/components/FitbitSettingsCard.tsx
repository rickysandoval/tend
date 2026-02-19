/**
 * FitbitSettingsCard — Fitbit integration card for the Settings screen.
 *
 * States:
 *  - Disconnected: "Fitbit" label + "Connect" button
 *  - Connected: green badge + activity picker + sync status + disconnect
 */

import { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
  Modal,
  ScrollView,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { Typography } from "@/constants/Typography";
import {
  useFitbitStatus,
  useConnectFitbit,
  useDisconnectFitbit,
  useUpdateFitbitIntegration,
  useFitbitSync,
} from "@/hooks/use-fitbit";
import { useActivities } from "@/hooks/use-activities";
import { getFitbitConsentUrl } from "@/lib/api/fitbit";
import { ApiError } from "@/lib/api-client";

// ---------------------------------------------------------------------------
// Relative time formatting
// ---------------------------------------------------------------------------

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ---------------------------------------------------------------------------
// FitbitSettingsCard
// ---------------------------------------------------------------------------

export function FitbitSettingsCard() {
  const { data: status, isLoading: statusLoading } = useFitbitStatus();
  const connectMutation = useConnectFitbit();
  const disconnectMutation = useDisconnectFitbit();
  const updateIntegration = useUpdateFitbitIntegration();
  const syncMutation = useFitbitSync();
  const { data: activitiesData } = useActivities({ state: "active" });

  const [isConnecting, setIsConnecting] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pendingActivityId, setPendingActivityId] = useState<string | null>(null);

  const activeActivities = activitiesData?.data ?? [];
  const selectedActivity = activeActivities.find(
    (activity) => activity.id === status?.targetActivityId
  );

  const sortedActivities = useMemo(
    () => [...activeActivities].sort((a, b) => a.name.localeCompare(b.name)),
    [activeActivities]
  );

  useEffect(() => {
    if (!pickerVisible) return;
    setPendingActivityId(status?.targetActivityId ?? null);
  }, [pickerVisible, status?.targetActivityId]);

  // --- Connect flow ---
  const handleConnect = useCallback(async () => {
    setIsConnecting(true);
    try {
      const platform = Platform.OS === "web" ? "web" : "native";
      const { url } = await getFitbitConsentUrl(platform);

      // Open OAuth in system browser
      const result = await WebBrowser.openAuthSessionAsync(
        url,
        Linking.createURL("fitbit-callback")
      );

      if (result.type === "success" && result.url) {
        // Extract the authorization code from the redirect URL
        const parsed = Linking.parse(result.url);
        const code = parsed.queryParams?.code as string | undefined;
        const state = parsed.queryParams?.state as string | undefined;

        if (code && state) {
          await connectMutation.mutateAsync({ code, state, platform });
        }
      }
    } catch {
      // Connection failed silently
    } finally {
      setIsConnecting(false);
    }
  }, [connectMutation]);

  // --- Disconnect flow ---
  const handleDisconnect = useCallback(() => {
    if (Platform.OS === "web") {
      if (
        confirm(
          "Disconnect Fitbit? Future workouts won't be imported. Your existing touchpoints will stay."
        )
      ) {
        disconnectMutation.mutate();
      }
      return;
    }

    Alert.alert(
      "Disconnect Fitbit?",
      "Future workouts won't be imported. Your existing touchpoints will stay.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: () => disconnectMutation.mutate(),
        },
      ]
    );
  }, [disconnectMutation]);

  const openPicker = useCallback(() => {
    setPickerVisible(true);
  }, []);

  const closePicker = useCallback(() => {
    setPickerVisible(false);
  }, []);

  const handleSavePicker = useCallback(async () => {
    if (!pendingActivityId) return;
    if (pendingActivityId === status?.targetActivityId) {
      closePicker();
      return;
    }
    await updateIntegration.mutateAsync(pendingActivityId);
    closePicker();
  }, [pendingActivityId, status?.targetActivityId, updateIntegration, closePicker]);

  // --- Loading state ---
  if (statusLoading) {
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Fitbit</Text>
          <Text style={styles.statusText}>Loading…</Text>
        </View>
      </View>
    );
  }

  // --- Disconnected state ---
  if (!status?.connected) {
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Fitbit</Text>
          <Pressable
            style={[
              styles.actionButton,
              isConnecting && styles.actionButtonDisabled,
            ]}
            onPress={handleConnect}
            disabled={isConnecting}
          >
            <Text style={styles.actionButtonText}>
              {isConnecting ? "Connecting…" : "Connect"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // --- Connected state ---
  return (
    <View style={styles.card}>
      {/* Connection header */}
      <View style={styles.row}>
        <View style={styles.labelGroup}>
          <Text style={styles.label}>Fitbit</Text>
          <View style={styles.connectedBadge}>
            <Text style={styles.connectedBadgeText}>Connected</Text>
          </View>
        </View>
      </View>

      {/* Selected activity (compact by default) */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Import workouts to:</Text>
        {selectedActivity ? (
          <View style={styles.selectedActivityRow}>
            <View style={styles.selectedActivityPill}>
              <Text style={styles.selectedActivityText}>{selectedActivity.name}</Text>
            </View>
            <Pressable onPress={openPicker} hitSlop={8}>
              <Text style={styles.linkAction}>Change</Text>
            </Pressable>
          </View>
        ) : activeActivities.length > 0 ? (
          <Pressable onPress={openPicker} style={styles.chooseActivityButton}>
            <Text style={styles.chooseActivityButtonText}>Choose activity</Text>
          </Pressable>
        ) : (
          <Text style={styles.emptyText}>No active activities. Create one first.</Text>
        )}
      </View>

      {/* Sync status */}
      {status.targetActivityId && (
        <View style={styles.section}>
          <View style={styles.syncRow}>
            <Text style={styles.syncText}>
              {status.lastSyncedAt
                ? `Last synced: ${formatRelativeTime(status.lastSyncedAt)}`
                : "Not synced yet"}
            </Text>
            <Pressable
              style={[
                styles.syncButton,
                syncMutation.isPending && styles.syncButtonDisabled,
              ]}
              onPress={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
            >
              <FontAwesome
                name="refresh"
                size={12}
                color={
                  syncMutation.isPending
                    ? Colors.light.textMuted
                    : Colors.light.tint
                }
              />
              <Text
                style={[
                  styles.syncButtonText,
                  syncMutation.isPending && styles.syncButtonTextDisabled,
                ]}
              >
                {syncMutation.isPending ? "Syncing…" : "Sync now"}
              </Text>
            </Pressable>
          </View>
          {syncMutation.isSuccess && (
            <Text style={styles.syncResult}>
              {syncMutation.data.synced > 0
                ? `Imported ${syncMutation.data.synced} workout${syncMutation.data.synced > 1 ? "s" : ""}`
                : "All up to date"}
            </Text>
          )}
          {syncMutation.isError && (
            <Text style={styles.syncError}>
              {(syncMutation.error as ApiError)?.code === "FITBIT_AUTH_FAILED"
                ? "Connection expired. Tap Reconnect below to re-authorize (your activity link is kept)."
                : "Couldn't reach Fitbit — try again in a moment"}
            </Text>
          )}
        </View>
      )}

      {/* Reconnect only when sync failed with auth expired; Disconnect always */}
      <View style={[styles.section, styles.disconnectSection]}>
        {syncMutation.isError &&
          (syncMutation.error as ApiError)?.code === "FITBIT_AUTH_FAILED" && (
            <Pressable
              onPress={handleConnect}
              disabled={isConnecting}
              style={styles.reconnectRow}
            >
              {isConnecting ? (
                <Text style={styles.disconnectText}>Connecting…</Text>
              ) : (
                <Text style={styles.reconnectText}>Reconnect</Text>
              )}
            </Pressable>
          )}
        <Pressable onPress={handleDisconnect} style={styles.disconnectRow}>
          <Text style={styles.disconnectText}>Disconnect</Text>
        </Pressable>
      </View>

      {/* Activity picker modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={closePicker}
      >
        <Pressable style={styles.modalOverlay} onPress={closePicker}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Choose activity for Fitbit imports</Text>

            <ScrollView style={styles.modalList} contentContainerStyle={styles.modalListContent}>
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Activities</Text>
                {sortedActivities.map((activity) => {
                  const selected = pendingActivityId === activity.id;
                  return (
                    <Pressable
                      key={activity.id}
                      style={[styles.modalRow, selected && styles.modalRowSelected]}
                      onPress={() => setPendingActivityId(activity.id)}
                    >
                      <Text style={[styles.modalRowText, selected && styles.modalRowTextSelected]}>
                        {activity.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable onPress={closePicker} style={styles.modalCancelButton}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSavePicker}
                disabled={!pendingActivityId || updateIntegration.isPending}
                style={[
                  styles.modalSaveButton,
                  (!pendingActivityId || updateIntegration.isPending) &&
                    styles.modalSaveButtonDisabled,
                ]}
              >
                <Text style={styles.modalSaveText}>
                  {updateIntegration.isPending ? "Saving…" : "Save"}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  label: {
    ...Typography.body,
    color: Colors.light.text,
  },
  statusText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  connectedBadge: {
    backgroundColor: "#dcfce7",
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.badgePaddingH,
    paddingVertical: 2,
  },
  connectedBadgeText: {
    ...Typography.metadata,
    color: Colors.light.success,
  },
  linkAction: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "600",
  },
  actionButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  actionButtonDisabled: {
    backgroundColor: Colors.light.surfaceRaised,
  },
  actionButtonText: {
    ...Typography.metadata,
    color: "#fff",
    fontWeight: "600",
  },
  section: {
    gap: Spacing.xs,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  selectedActivityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  selectedActivityPill: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.surfaceRaised,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  selectedActivityText: {
    ...Typography.caption,
    color: Colors.light.text,
    fontWeight: "600",
  },
  chooseActivityButton: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.surfaceRaised,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  chooseActivityButtonText: {
    ...Typography.caption,
    color: Colors.light.tint,
    fontWeight: "600",
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontStyle: "italic",
  },
  syncRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  syncText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  syncButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  syncButtonDisabled: {
    opacity: 0.5,
  },
  syncButtonText: {
    ...Typography.metadata,
    color: Colors.light.tint,
  },
  syncButtonTextDisabled: {
    color: Colors.light.textMuted,
  },
  syncResult: {
    ...Typography.metadata,
    color: Colors.light.success,
  },
  syncError: {
    ...Typography.metadata,
    color: Colors.light.danger,
  },
  disconnectSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.borderLight,
    paddingTop: Spacing.md,
    gap: Spacing.xs,
  },
  reconnectRow: {
    paddingVertical: Spacing.xs,
  },
  reconnectText: {
    ...Typography.caption,
    color: Colors.light.tint,
  },
  disconnectRow: {
    paddingVertical: Spacing.xs,
  },
  disconnectText: {
    ...Typography.caption,
    color: Colors.light.danger,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  modalCard: {
    maxHeight: "80%",
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  modalTitle: {
    ...Typography.body,
    color: Colors.light.text,
    fontWeight: "700",
  },
  modalList: {
    maxHeight: 360,
  },
  modalListContent: {
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  modalSection: {
    gap: Spacing.xs,
  },
  modalSectionTitle: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontWeight: "600",
  },
  modalRow: {
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.light.surfaceRaised,
  },
  modalRowSelected: {
    backgroundColor: Colors.light.surfaceRaised,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  modalRowText: {
    ...Typography.caption,
    color: Colors.light.text,
  },
  modalRowTextSelected: {
    color: Colors.light.text,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  modalCancelButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  modalCancelText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  modalSaveButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: Spacing.badgeRadius,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  modalSaveButtonDisabled: {
    backgroundColor: Colors.light.surfaceRaised,
  },
  modalSaveText: {
    ...Typography.caption,
    color: "#fff",
    fontWeight: "600",
  },
});
