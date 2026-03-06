/**
 * Thread Detail composition hook.
 *
 * Combines thread, objectives, and touchpoints into a single
 * typed view-model for the detail screen. All derived values are
 * computed from canonical query data — no duplicated state mirrors.
 */

import { useMemo } from "react";
import { useThread } from "./use-threads";
import { useObjectives } from "./use-objectives";
import { useTouchpoints } from "./use-touchpoints";
import { getCalendarDaysAgo } from "@/lib/thread-helpers";
import type { Thread, Objective, Touchpoint, ObjectiveStatus } from "@/lib/api/types";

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

export interface ThreadDetailViewModel {
  /** The thread entity, or undefined while loading. */
  thread: Thread | undefined;

  /** Objectives grouped by status. */
  objectives: ObjectivesByStatus;

  /** Aggregate counts for each objective status. */
  objectiveSummary: ObjectiveSummary;

  /** Touchpoints in reverse-chronological order (newest first). */
  touchpoints: Touchpoint[];

  /** Number of days since the thread was last touched, or undefined if never touched. */
  daysSinceLastTouch: number | undefined;

  /** Whether the thread has exceeded its gentle interval. */
  isOverdue: boolean;

  /** Human-readable state label for badge display. */
  stateLabel: string;

  // --- Query states ---
  isLoading: boolean;
  isRefetching: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;

  /** Individual query states for granular UI control. */
  queries: {
    thread: { isLoading: boolean; isError: boolean; error: Error | null };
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
  return getCalendarDaysAgo(lastDate, now);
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

export function useThreadDetail(threadId: string): ThreadDetailViewModel {
  const threadQuery = useThread(threadId);
  const objectivesQuery = useObjectives(threadId);
  const touchpointsQuery = useTouchpoints(threadId);

  const thread = threadQuery.data?.data;
  const rawObjectives = objectivesQuery.data?.data ?? [];
  const rawTouchpoints = touchpointsQuery.data?.data ?? [];

  const derived = useMemo(() => {
    const objectivesByStatus = groupObjectivesByStatus(rawObjectives);
    const objectiveSummary = computeObjectiveSummary(objectivesByStatus);
    const touchpoints = sortTouchpointsDesc(rawTouchpoints);
    const daysSinceLastTouch = computeDaysSinceLastTouch(thread?.lastTouchedAt);
    const isOverdue = computeIsOverdue(daysSinceLastTouch, thread?.gentleIntervalDays);
    const stateLabel = STATE_LABELS[thread?.state ?? ""] ?? "Unknown";

    return {
      objectives: objectivesByStatus,
      objectiveSummary,
      touchpoints,
      daysSinceLastTouch,
      isOverdue,
      stateLabel,
    };
  }, [rawObjectives, rawTouchpoints, thread?.lastTouchedAt, thread?.gentleIntervalDays, thread?.state]);

  const isLoading =
    threadQuery.isLoading || objectivesQuery.isLoading || touchpointsQuery.isLoading;
  const isRefetching =
    threadQuery.isRefetching || objectivesQuery.isRefetching || touchpointsQuery.isRefetching;
  const isError =
    threadQuery.isError || objectivesQuery.isError || touchpointsQuery.isError;
  const error =
    threadQuery.error ?? objectivesQuery.error ?? touchpointsQuery.error ?? null;

  const refetch = () => {
    threadQuery.refetch();
    objectivesQuery.refetch();
    touchpointsQuery.refetch();
  };

  return {
    thread,
    ...derived,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
    queries: {
      thread: {
        isLoading: threadQuery.isLoading,
        isError: threadQuery.isError,
        error: threadQuery.error,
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
