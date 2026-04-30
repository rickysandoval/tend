import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useCallback } from "react";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { Typography } from "@/constants/Typography";
import { useAuth } from "@/contexts/auth";
import { useSupabaseAuth } from "@/app/_layout";
import { FitbitSettingsCard } from "@/components/FitbitSettingsCard";
import { listThreads, deleteThread } from "@/lib/api/threads";
import { listLifeAreas, deleteLifeArea } from "@/lib/api/life-areas";
import { threadKeys } from "@/hooks/use-threads";
import { clearOnboardingCompleted, clearFirstRunTourState } from "@/lib/onboarding-storage";
import { getResetDate, setResetDate, clearResetDate } from "@/lib/reset-storage";
import { lifeAreaKeys } from "@/hooks/use-life-areas";
import { ResetDateSheet } from "@/components/ResetDateSheet";

// ---------------------------------------------------------------------------
// Section component — reusable card-like wrapper for settings groups
// ---------------------------------------------------------------------------

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={sectionStyles.container}>
      <Text style={sectionStyles.title}>{title}</Text>
      <View style={sectionStyles.card}>{children}</View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Row component — a tappable row within a settings section
// ---------------------------------------------------------------------------

function SettingsRow({
  label,
  value,
  onPress,
  danger,
  last,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const content = (
    <View style={[rowStyles.container, !last && rowStyles.border]}>
      <Text
        style={[rowStyles.label, danger && rowStyles.labelDanger]}
      >
        {label}
      </Text>
      {value ? <Text style={rowStyles.value}>{value}</Text> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => pressed && rowStyles.pressed}
        accessibilityRole="button"
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

// ---------------------------------------------------------------------------
// Settings screen
// ---------------------------------------------------------------------------

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const queryClient = useQueryClient();

  const appVersion = Constants.expoConfig?.version ?? "—";

  const [resetDate, setResetDateState] = useState<string | null>(null);
  const [showResetDateSheet, setShowResetDateSheet] = useState(false);

  useEffect(() => {
    getResetDate().then(setResetDateState);
  }, []);

  const formatResetDate = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  };

  const handleSaveResetDate = useCallback(async (date: string) => {
    await setResetDate(date);
    setResetDateState(date);
  }, []);

  const handleClearResetDate = useCallback(() => {
    Alert.alert(
      "Clear reset date?",
      "Activity calculations will go back to using your full history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            await clearResetDate();
            setResetDateState(null);
          },
        },
      ]
    );
  }, []);

  async function handleResetForOnboarding() {
    try {
      const threadsRes = await listThreads({ limit: 200 });
      for (const thread of threadsRes.data) {
        await deleteThread(thread.id);
      }
      const areasRes = await listLifeAreas();
      for (const area of areasRes.data) {
        await deleteLifeArea(area.id);
      }
      await clearOnboardingCompleted();
      await clearFirstRunTourState();
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({ queryKey: lifeAreaKeys.lists() });
      router.replace("/(tabs)");
    } catch (err) {
      console.error("Reset failed", err);
    }
  }

  return (
    <View style={styles.screenWrap}>
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      {/* ── Integrations ─────────────────────────── */}
      <SettingsSection title="Integrations">
        <FitbitSettingsCard />
      </SettingsSection>

      {/* ── Dev / tuning (dev builds only) ────────────────────────── */}
      {__DEV__ && (
        <SettingsSection title="Development">
          <SettingsRow
            label="Viz tuning"
            value="Sliders for circle algorithm"
            onPress={() => router.push("/tune-v2")}
          />
          <SettingsRow
            label="Reset for onboarding test"
            value="Deletes all threads and life areas"
            onPress={handleResetForOnboarding}
            danger
            last
          />
        </SettingsSection>
      )}

      {/* ── Activity Baseline ────────────────────── */}
      <SettingsSection title="Activity Baseline">
        <View style={resetStyles.descRow}>
          <Text style={resetStyles.desc}>
            Set a reset date to treat earlier touches as if they didn't happen.
            Threads not touched since that date will appear as needing attention.
            Your history is preserved.
          </Text>
        </View>
        <SettingsRow
          label={resetDate ? "Reset date" : "Set reset date"}
          value={resetDate ? formatResetDate(resetDate) : "Not set"}
          onPress={() => setShowResetDateSheet(true)}
        />
        {resetDate ? (
          <SettingsRow
            label="Clear reset date"
            onPress={handleClearResetDate}
            danger
            last
          />
        ) : null}
      </SettingsSection>

      {/* ── Account ──────────────────────────────── */}
      <SettingsSection title="Account">
        {useSupabaseAuth ? (
          <SettingsRow
            label="Sign out"
            onPress={signOut}
            danger
            last
          />
        ) : (
          <View style={emptyStyles.container}>
            <Text style={emptyStyles.text}>Dev mode — no account</Text>
          </View>
        )}
      </SettingsSection>

      {/* ── About ────────────────────────────────── */}
      <SettingsSection title="About">
        <SettingsRow label="App version" value={appVersion} last />
      </SettingsSection>
    </ScrollView>
    <ResetDateSheet
      visible={showResetDateSheet}
      onClose={() => setShowResetDateSheet(false)}
      currentDate={resetDate}
      onSave={handleSaveResetDate}
    />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  screenWrap: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  screen: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
    gap: Spacing.sectionGap,
  },
});

const sectionStyles = StyleSheet.create({
  container: {
    gap: Spacing.sectionHeaderGap,
  },
  title: {
    ...Typography.overline,
    color: Colors.light.textSecondary,
    paddingHorizontal: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Spacing.cardRadius,
    overflow: "hidden",
  },
});

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 48,
  },
  border: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.borderLight,
  },
  label: {
    ...Typography.body,
    color: Colors.light.text,
  },
  labelDanger: {
    color: Colors.light.danger,
  },
  value: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  pressed: {
    opacity: 0.6,
  },
});

const resetStyles = StyleSheet.create({
  descRow: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.borderLight,
  },
  desc: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    lineHeight: 18,
  },
});

const emptyStyles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
  },
  text: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
});
