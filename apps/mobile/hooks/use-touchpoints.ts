/**
 * Touchpoint query and mutation hooks.
 * Touchpoints are append-only — only create is exposed.
 *
 * useCreateTouchpoint uses optimistic updates:
 *  - Immediately adds a placeholder touchpoint to the cache
 *  - Rolls back on failure
 *  - Invalidates on settle to sync with server
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import {
  listTouchpoints,
  createTouchpoint,
} from "@/lib/api/touchpoints";
import { activityKeys } from "./use-activities";
import type {
  TouchpointListResponse,
  TouchpointResponse,
  CreateTouchpointRequest,
} from "@/lib/api/types";

// --- Query keys ---

export const touchpointKeys = {
  all: ["touchpoints"] as const,
  lists: () => [...touchpointKeys.all, "list"] as const,
  listByActivity: (activityId: string) =>
    [...touchpointKeys.lists(), { activityId }] as const,
};

// --- Query hooks ---

/** Fetch touchpoints for a specific activity. */
export function useTouchpoints(
  activityId: string,
  options?: Omit<
    UseQueryOptions<TouchpointListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<TouchpointListResponse, Error>({
    queryKey: touchpointKeys.listByActivity(activityId),
    queryFn: () => listTouchpoints(activityId),
    enabled: !!activityId,
    ...options,
  });
}

// --- Mutation hooks ---

interface TouchpointSnapshot {
  previousTouchpoints: TouchpointListResponse | undefined;
  previousActivityList: unknown;
}

/**
 * Create a new touchpoint with optimistic update.
 *
 * Optimistically:
 *  - Prepends a placeholder touchpoint to the activity's touchpoint list
 *  - Invalidates activity lists (lastTouchedAt changes)
 *
 * On error:
 *  - Rolls back to the previous cache state
 *
 * On settle:
 *  - Re-fetches to sync with server truth
 */
export function useCreateTouchpoint() {
  const queryClient = useQueryClient();

  return useMutation<
    TouchpointResponse,
    Error,
    CreateTouchpointRequest,
    TouchpointSnapshot
  >({
    mutationFn: createTouchpoint,

    onMutate: async (newTouchpoint) => {
      // Cancel in-flight queries
      const tpKey = touchpointKeys.listByActivity(newTouchpoint.activityId);
      await queryClient.cancelQueries({ queryKey: tpKey });
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });

      // Snapshot current state for rollback
      const previousTouchpoints =
        queryClient.getQueryData<TouchpointListResponse>(tpKey);
      const previousActivityList =
        queryClient.getQueryData(activityKeys.lists());

      // Optimistically add the touchpoint
      queryClient.setQueryData<TouchpointListResponse>(tpKey, (old) => {
        if (!old) return old;
        const optimisticTp = {
          id: `optimistic-${Date.now()}`,
          activityId: newTouchpoint.activityId,
          userId: "",
          timestamp: newTouchpoint.timestamp,
          note: newTouchpoint.note,
          source: newTouchpoint.source,
        };
        return {
          data: [optimisticTp, ...old.data],
          meta: { ...old.meta, total: old.meta.total + 1 },
        };
      });

      return { previousTouchpoints, previousActivityList };
    },

    onError: (_err, variables, context) => {
      // Rollback on failure
      if (context?.previousTouchpoints !== undefined) {
        queryClient.setQueryData(
          touchpointKeys.listByActivity(variables.activityId),
          context.previousTouchpoints
        );
      }
      if (context?.previousActivityList !== undefined) {
        queryClient.setQueryData(
          activityKeys.lists(),
          context.previousActivityList
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      // Always re-sync from server
      queryClient.invalidateQueries({ queryKey: touchpointKeys.lists() });
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}
