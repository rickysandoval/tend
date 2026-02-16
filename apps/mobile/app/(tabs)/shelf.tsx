import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useState, useCallback } from "react";
import { useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { Typography } from "@/constants/Typography";
import { Spacing } from "@/constants/Spacing";
import { useShelfActivitiesByLifeArea } from "@/hooks/use-life-areas";
import { ShelfLifeAreaSection } from "@/components/ShelfLifeAreaSection";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { CreateActivityFAB } from "@/components/CreateActivityFAB";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";

/**
 * Shelf / Ideas screen — shows shelved/idea activities grouped by life area.
 *
 * Users can:
 *  - View shelved/idea activities by life area
 *  - Navigate to detail to add notes
 *  - Promote a shelf item to active
 *  - Log a quick touchpoint without activating
 */
export default function ShelfScreen() {
  const router = useRouter();
  const { areas, isLoading, isError, error, refetch } =
    useShelfActivitiesByLifeArea();
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());

  const handleMutationError = useCallback((message: string) => {
    setMutationError(message);
  }, []);

  const handleToggleArea = useCallback((areaKey: string) => {
    setExpandedAreas((prev) => {
      const next = new Set(prev);
      if (next.has(areaKey)) next.delete(areaKey);
      else next.add(areaKey);
      return next;
    });
  }, []);

  const handleNavigateToLifeArea = useCallback(
    (lifeAreaId: string) => {
      router.push(`/life-area/${lifeAreaId}`);
    },
    [router]
  );

  if (isLoading) {
    return (
      <View style={styles.screenContainer}>
        <LoadingView message="Loading shelf…" />
        <CreateActivityFAB />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.screenContainer}>
        <ErrorView
          message={error?.message ?? "Couldn't load shelf"}
          onRetry={() => refetch()}
        />
        <CreateActivityFAB />
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* Mutation error feedback */}
        {mutationError ? (
          <MutationErrorBanner
            message={mutationError}
            onDismiss={() => setMutationError(null)}
          />
        ) : null}

        <Text style={styles.heading}>Shelf / Ideas</Text>
        <Text style={styles.subtext}>
          Threads waiting for the right moment
        </Text>

        <View style={styles.section}>
          {areas.length > 0 ? (
            areas.map((area) => (
              <ShelfLifeAreaSection
                key={area.id ?? area.name}
                area={area}
                expanded={expandedAreas.has(area.id ?? area.name)}
                onToggle={() => handleToggleArea(area.id ?? area.name)}
                onMutationError={handleMutationError}
                onNavigate={handleNavigateToLifeArea}
              />
            ))
          ) : (
            <EmptyView
              title="No ideas yet"
              hint="Tap + to capture one whenever inspiration strikes"
            />
          )}
        </View>
      </ScrollView>

      <CreateActivityFAB />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.screenBottomPadding,
  },
  heading: {
    ...Typography.title,
    color: Colors.light.text,
    marginBottom: Spacing.xs,
  },
  subtext: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
});
