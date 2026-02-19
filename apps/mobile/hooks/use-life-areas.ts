/**
 * Life area hooks — fetch life areas from backend and group activities.
 *
 * Life areas are now first-class backend entities fetched via GET /life-areas.
 * Activities reference life areas via `lifeAreaId`.
 * Grouping merges fetched life area metadata (color, name) with activities.
 *
 * Usage:
 *   const { areas, allActivities } = useActivitiesByLifeArea();
 *   const { lifeAreas } = useLifeAreas();
 */

import { useMemo } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useActivities, useActiveActivities, useShelfActivities } from "./use-activities";
import {
  groupActivitiesByLifeArea,
  type LifeAreaGroup,
} from "@/lib/life-areas";
import type {
  Activity,
  LifeArea,
  LifeAreaListResponse,
  LifeAreaResponse,
  CreateLifeAreaRequest,
  UpdateLifeAreaRequest,
} from "@/lib/api/types";
import {
  listLifeAreas,
  getLifeArea,
  createLifeArea,
  updateLifeArea,
} from "@/lib/api/life-areas";

// --- Query keys ---

export const lifeAreaKeys = {
  all: ["lifeAreas"] as const,
  lists: () => [...lifeAreaKeys.all, "list"] as const,
  list: () => [...lifeAreaKeys.lists()] as const,
  details: () => [...lifeAreaKeys.all, "detail"] as const,
  detail: (id: string) => [...lifeAreaKeys.details(), id] as const,
};

// --- Life Area query hooks ---

/** Fetch all life areas for the current user. */
export function useLifeAreas() {
  return useQuery<LifeAreaListResponse, Error>({
    queryKey: lifeAreaKeys.list(),
    queryFn: listLifeAreas,
  });
}

/** Fetch a single life area by ID. */
export function useLifeArea(id: string) {
  return useQuery<LifeAreaResponse, Error>({
    queryKey: lifeAreaKeys.detail(id),
    queryFn: () => getLifeArea(id),
    enabled: !!id,
  });
}

/** Create a life area (idempotent by name). Invalidates list on success. */
export function useCreateLifeArea() {
  const queryClient = useQueryClient();

  return useMutation<LifeAreaResponse, Error, CreateLifeAreaRequest>({
    mutationFn: createLifeArea,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: lifeAreaKeys.lists() });
    },
  });
}

/** Update a life area (name and/or color). Invalidates list and detail on success. */
export function useUpdateLifeArea() {
  const queryClient = useQueryClient();

  return useMutation<
    LifeAreaResponse,
    Error,
    { id: string; body: UpdateLifeAreaRequest }
  >({
    mutationFn: ({ id, body }) => updateLifeArea(id, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: lifeAreaKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: lifeAreaKeys.detail(variables.id),
      });
    },
  });
}

// --- Activity grouping hooks (now using backend life areas) ---

/**
 * Hook: group ALL activities (across all states) by life area.
 *
 * Fetches life areas from backend and merges with activity data.
 * Returns grouped data ready for rendering:
 *   - `areas`: LifeAreaGroup[] with color, activities, metadata
 *   - `allActivities`: flat list for convenience
 *   - `lifeAreas`: raw LifeArea entities from backend
 *   - loading/error states
 */
export function useActivitiesByLifeArea() {
  const activityQuery = useActivities({ limit: 100 }); // all states, enough for overview/all-threads
  const lifeAreaQuery = useLifeAreas();
  const activities: Activity[] = activityQuery.data?.data ?? [];
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];

  const areas = useMemo(
    () => groupActivitiesByLifeArea(activities, lifeAreas),
    [activities, lifeAreas]
  );

  return {
    areas,
    allActivities: activities,
    lifeAreas,
    isLoading: activityQuery.isLoading || lifeAreaQuery.isLoading,
    isError: activityQuery.isError || lifeAreaQuery.isError,
    error: activityQuery.error || lifeAreaQuery.error,
    refetch: () => {
      activityQuery.refetch();
      lifeAreaQuery.refetch();
    },
  };
}

/**
 * Hook: group ACTIVE activities only by life area.
 *
 * Used on the Overview screen to show life-area-grouped layout
 * of just active activities.
 */
export function useActiveActivitiesByLifeArea() {
  const activityQuery = useActiveActivities();
  const lifeAreaQuery = useLifeAreas();
  const activities: Activity[] = activityQuery.data?.data ?? [];
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];

  const areas = useMemo(
    () => groupActivitiesByLifeArea(activities, lifeAreas),
    [activities, lifeAreas]
  );

  return {
    areas,
    allActivities: activities,
    lifeAreas,
    isLoading: activityQuery.isLoading || lifeAreaQuery.isLoading,
    isError: activityQuery.isError || lifeAreaQuery.isError,
    error: activityQuery.error || lifeAreaQuery.error,
    refetch: () => {
      activityQuery.refetch();
      lifeAreaQuery.refetch();
    },
  };
}

/**
 * Hook: group SHELF/IDEA activities by life area.
 *
 * Used on the Shelf screen to show life-area-grouped layout.
 */
export function useShelfActivitiesByLifeArea() {
  const activityQuery = useShelfActivities();
  const lifeAreaQuery = useLifeAreas();
  const activities: Activity[] = activityQuery.data?.data ?? [];
  const lifeAreas: LifeArea[] = lifeAreaQuery.data?.data ?? [];

  const areas = useMemo(
    () => groupActivitiesByLifeArea(activities, lifeAreas),
    [activities, lifeAreas]
  );

  return {
    areas,
    allActivities: activities,
    lifeAreas,
    isLoading: activityQuery.isLoading || lifeAreaQuery.isLoading,
    isError: activityQuery.isError || lifeAreaQuery.isError,
    error: activityQuery.error || lifeAreaQuery.error,
    refetch: () => {
      activityQuery.refetch();
      lifeAreaQuery.refetch();
    },
  };
}
