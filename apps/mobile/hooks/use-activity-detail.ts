/**
 * Activity Detail composition hook.
 *
 * Combines activity, objectives, and touchpoints into a single
 * typed view-model for the detail screen. All derived values are
 * computed from canonical query data — no duplicated state mirrors.
 *
 * The hook returns:
 *  - The activity entity
 *  - Objectives split by status (open / completed / archived)
 *  - Objective summary counts
 *  - Touchpoints in reverse-chronological order
 *  - Derived flags: isOverdue, daysSinceLastTouch, stateLabel
 *  - Aggregate loading/error states across all three queries
 */

import { useMemo } from "react";
import { useActivity } from "./use-activities";
import { useObjectives } from "./use-objectives";
import { useTouchpoints } from "./use-touchpoints";
import type { Activity, Objective, Touchpoint, ObjectiveStatus } from "@/lib/api/types";

// --- View-model types ---

export interface ObjectiveSummary {
  open: number;
  completed: number;
  archived: number;
  total: number;
}

export interface ObjectivesByStatus {
  open: Objective[];
  completed: Objective[];
  archived: Objective[];
}

export interface ActivityDetailViewModel {
  /** The activity entity, or undefined while loading. */
  activity: Activity | undefined;

  /** Objectives grouped by status. */
  objectives: ObjectivesByStatus;

  /** Aggregate counts for each objective status. */
  objectiveSummary: ObjectiveSummary;

  /** Touchpoints in reverse-chronological order (newest first). */
  touchpoints: Touchpoint[];

  /** Number of days since the activity was last touched, or undefined if never touched. */
  daysSinceLastTouch: number | undefined;

  /** Whether the activity has exceeded its gentle interval. */
  isOverdue: boolean;

  /** Human-readable state label for badge display. */
  stateLabel: string;

  // --- Query states ---
  isLoading: boolean;
  isError: boolean;
  error: Error | null;

  /** Individual query states for granular UI control. */
  queries: {
    activity: { isLoading: boolean; isError: boolean; error: Error | null };
    objectives: { isLoading: boolean; isError: boolean; error: Error | null };
    touchpoints: { isLoading: boolean; isError: boolean; error: Error | null };
  };
}

// --- Derived helpers (pure functions) ---

const STATE_LABELS: Record<string, string> = {
  idea: "Idea",
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};

function computeDaysSinceLastTouch(lastTouchedAt: string | undefined): number | undefined {
  if (!lastTouchedAt) return undefined;
  const lastDate = new Date(lastTouchedAt);
  const now = new Date();
  const diffMs = now.getTime() - lastDate.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function computeIsOverdue(
  daysSinceLastTouch: number | undefined,
  gentleIntervalDays: number | undefined
): boolean {
  if (daysSinceLastTouch === undefined || gentleIntervalDays === undefined) {
    return false;
  }
  return daysSinceLastTouch > gentleIntervalDays;
}

function groupObjectivesByStatus(objectives: Objective[]): ObjectivesByStatus {
  const result: ObjectivesByStatus = { open: [], completed: [], archived: [] };
  for (const obj of objectives) {
    const bucket = result[obj.status as ObjectiveStatus];
    if (bucket) {
      bucket.push(obj);
    }
  }
  return result;
}

function computeObjectiveSummary(grouped: ObjectivesByStatus): ObjectiveSummary {
  return {
    open: grouped.open.length,
    completed: grouped.completed.length,
    archived: grouped.archived.length,
    total: grouped.open.length + grouped.completed.length + grouped.archived.length,
  };
}

function sortTouchpointsDesc(touchpoints: Touchpoint[]): Touchpoint[] {
  return [...touchpoints].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// --- Composition hook ---

export function useActivityDetail(activityId: string): ActivityDetailViewModel {
  const activityQuery = useActivity(activityId);
  const objectivesQuery = useObjectives(activityId);
  const touchpointsQuery = useTouchpoints(activityId);

  const activity = activityQuery.data?.data;
  const rawObjectives = objectivesQuery.data?.data ?? [];
  const rawTouchpoints = touchpointsQuery.data?.data ?? [];

  // Derive all computed values in a single memoized pass
  const derived = useMemo(() => {
    const objectivesByStatus = groupObjectivesByStatus(rawObjectives);
    const objectiveSummary = computeObjectiveSummary(objectivesByStatus);
    const touchpoints = sortTouchpointsDesc(rawTouchpoints);
    const daysSinceLastTouch = computeDaysSinceLastTouch(activity?.lastTouchedAt);
    const isOverdue = computeIsOverdue(daysSinceLastTouch, activity?.gentleIntervalDays);
    const stateLabel = STATE_LABELS[activity?.state ?? ""] ?? "Unknown";

    return {
      objectives: objectivesByStatus,
      objectiveSummary,
      touchpoints,
      daysSinceLastTouch,
      isOverdue,
      stateLabel,
    };
  }, [rawObjectives, rawTouchpoints, activity?.lastTouchedAt, activity?.gentleIntervalDays, activity?.state]);

  // Aggregate loading/error across all queries
  const isLoading =
    activityQuery.isLoading || objectivesQuery.isLoading || touchpointsQuery.isLoading;
  const isError =
    activityQuery.isError || objectivesQuery.isError || touchpointsQuery.isError;
  const error =
    activityQuery.error ?? objectivesQuery.error ?? touchpointsQuery.error ?? null;

  return {
    activity,
    ...derived,
    isLoading,
    isError,
    error,
    queries: {
      activity: {
        isLoading: activityQuery.isLoading,
        isError: activityQuery.isError,
        error: activityQuery.error,
      },
      objectives: {
        isLoading: objectivesQuery.isLoading,
        isError: objectivesQuery.isError,
        error: objectivesQuery.error,
      },
      touchpoints: {
        isLoading: touchpointsQuery.isLoading,
        isError: touchpointsQuery.isError,
        error: touchpointsQuery.error,
      },
    },
  };
}
