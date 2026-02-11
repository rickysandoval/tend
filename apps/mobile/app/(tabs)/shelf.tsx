import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useState, useCallback } from "react";

import Colors from "@/constants/Colors";
import { Spacing } from "@/constants/Spacing";
import { useShelfActivities } from "@/hooks/use-activities";
import { ShelfActivityCard } from "@/components/ShelfActivityCard";
import { MutationErrorBanner } from "@/components/MutationErrorBanner";
import { CreateActivityFAB } from "@/components/CreateActivityFAB";
import { LoadingView, ErrorView, EmptyView } from "@/components/StateViews";

/**
 * Shelf / Ideas screen — shows shelved/idea activities.
 *
 * Users can:
 *  - View shelved/idea activities
 *  - Navigate to detail to add notes
 *  - Promote a shelf item to active
 *  - Log a quick touchpoint without activating
 *
 * Data is fetched via useShelfActivities (state=idea).
 */
export default function ShelfScreen() {
  const { data, isLoading, isError, error, refetch } = useShelfActivities();
  const [mutationError, setMutationError] = useState<string | null>(null);

  const handleMutationError = useCallback((message: string) => {
    setMutationError(message);
  }, []);

  const activities = data?.data ?? [];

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
          Activities waiting for the right moment
        </Text>

        <View style={styles.section}>
          {activities.length > 0 ? (
            activities.map((activity) => (
              <ShelfActivityCard
                key={activity.id}
                activity={activity}
                onMutationError={handleMutationError}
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
    fontSize: 28,
    fontWeight: "700",
    color: Colors.light.text,
    marginBottom: 4,
  },
  subtext: {
    fontSize: 15,
    color: Colors.light.textSecondary,
    marginBottom: 28,
  },
  section: {
    marginBottom: 28,
  },
});
