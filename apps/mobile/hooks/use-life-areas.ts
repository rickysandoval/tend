/**
 * Life area hooks — group activities by category into life areas.
 *
 * Pure client-side derivation from the existing `category` field.
 * No backend changes needed.
 *
 * Usage:
 *   const { areas, allActivities } = useActivitiesByLifeArea();
 */

import { useMemo } from "react";
import { useActivities, useActiveActivities } from "./use-activities";
import {
  groupActivitiesByLifeArea,
  getUniqueLifeAreas,
  type LifeArea,
} from "@/lib/life-areas";
import type { Activity } from "@/lib/api/types";

/**
 * Hook: group ALL activities (across all states) by life area.
 *
 * Returns grouped data ready for rendering:
 *   - `areas`: LifeArea[] with color, activities, metadata
 *   - `allActivities`: flat list for convenience
 *   - `uniqueAreaNames`: distinct category strings for pickers
 *   - loading/error states from the underlying query
 */
export function useActivitiesByLifeArea() {
  const query = useActivities(); // all states
  const activities: Activity[] = query.data?.data ?? [];

  const areas = useMemo(
    () => groupActivitiesByLifeArea(activities),
    [activities]
  );

  const uniqueAreaNames = useMemo(
    () => getUniqueLifeAreas(activities),
    [activities]
  );

  return {
    areas,
    allActivities: activities,
    uniqueAreaNames,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Hook: group ACTIVE activities only by life area.
 *
 * Used on the Overview screen to show life-area-grouped layout
 * of just active activities.
 */
export function useActiveActivitiesByLifeArea() {
  const query = useActiveActivities();
  const activities: Activity[] = query.data?.data ?? [];

  const areas = useMemo(
    () => groupActivitiesByLifeArea(activities),
    [activities]
  );

  return {
    areas,
    allActivities: activities,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
