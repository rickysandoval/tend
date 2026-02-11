/**
 * Activity State Transitions — contextual actions on the Detail screen.
 *
 * Shows only valid transitions for the current activity state.
 * Uses calm, philosophy-aligned copy from the PRD:
 *
 *  | Current State | → Target State | Copy |
 *  |--------------|---------------|------|
 *  | Active       | Completed     | "Mark as complete" |
 *  | Active       | Idea/Shelf    | "Move to shelf — it'll be here when you're ready" |
 *  | Active       | Archived      | "Archive — you can always bring it back" |
 *  | Idea         | Active        | "Start working on this" |
 *  | Idea         | Archived      | "Archive" |
 *  | Completed    | Active        | "Pick this back up" |
 *  | Completed    | Archived      | "Archive" |
 *  | Archived     | Active        | "Bring this back" |
 *  | Archived     | Idea          | "Move to ideas" |
 *
 * Transitions are optimistic with rollback on failure.
 */

import { useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { ComponentProps } from "react";

import Colors from "@/constants/Colors";
import { useTransitionActivity } from "@/hooks/use-activities";
import type { Activity, ActivityState } from "@/lib/api/types";

// --- Transition definitions ---

interface TransitionOption {
  toState: ActivityState;
  label: string;
  icon: ComponentProps<typeof FontAwesome>["name"];
  color: string;
}

const TRANSITION_MAP: Record<ActivityState, TransitionOption[]> = {
  active: [
    {
      toState: "completed",
      label: "Mark as complete",
      icon: "check-circle",
      color: Colors.light.success,
    },
    {
      toState: "idea",
      label: "Move to shelf — it'll be here when you're ready",
      icon: "lightbulb-o",
      color: Colors.light.textSecondary,
    },
    {
      toState: "archived",
      label: "Archive — you can always bring it back",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  idea: [
    {
      toState: "active",
      label: "Start working on this",
      icon: "play-circle",
      color: Colors.light.tint,
    },
    {
      toState: "archived",
      label: "Archive",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  completed: [
    {
      toState: "active",
      label: "Pick this back up",
      icon: "refresh",
      color: Colors.light.tint,
    },
    {
      toState: "archived",
      label: "Archive",
      icon: "archive",
      color: Colors.light.textMuted,
    },
  ],
  archived: [
    {
      toState: "active",
      label: "Bring this back",
      icon: "undo",
      color: Colors.light.tint,
    },
    {
      toState: "idea",
      label: "Move to ideas",
      icon: "lightbulb-o",
      color: Colors.light.textSecondary,
    },
  ],
};

// --- Props ---

interface ActivityTransitionsProps {
  activity: Activity;
}

export function ActivityTransitions({ activity }: ActivityTransitionsProps) {
  const transitionMutation = useTransitionActivity();

  const transitions = TRANSITION_MAP[activity.state] ?? [];

  const handleTransition = useCallback(
    (toState: ActivityState) => {
      transitionMutation.mutate({
        id: activity.id,
        body: { toState },
      });
    },
    [activity.id, transitionMutation]
  );

  if (transitions.length === 0) return null;

  return (
    <View style={styles.container}>
      {transitions.map((transition) => (
        <Pressable
          key={transition.toState}
          style={({ pressed }) => [
            styles.transitionButton,
            pressed && styles.transitionButtonPressed,
          ]}
          onPress={() => handleTransition(transition.toState)}
          disabled={transitionMutation.isPending}
        >
          <FontAwesome
            name={transition.icon}
            size={16}
            color={transition.color}
            style={styles.icon}
          />
          <Text
            style={[styles.transitionLabel, { color: transition.color }]}
            numberOfLines={2}
          >
            {transition.label}
          </Text>
        </Pressable>
      ))}

      {transitionMutation.isPending ? (
        <Text style={styles.statusText}>Updating…</Text>
      ) : null}
      {transitionMutation.error ? (
        <Text style={styles.errorText}>
          {transitionMutation.error.message || "Couldn't update — try again"}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  transitionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginBottom: 8,
  },
  transitionButtonPressed: {
    opacity: 0.7,
    backgroundColor: Colors.light.background,
  },
  icon: {
    marginRight: 12,
    width: 20,
    textAlign: "center",
  },
  transitionLabel: {
    fontSize: 15,
    flex: 1,
  },
  statusText: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: "center",
    marginTop: 4,
  },
  errorText: {
    fontSize: 13,
    color: Colors.light.warning,
    textAlign: "center",
    marginTop: 4,
  },
});
