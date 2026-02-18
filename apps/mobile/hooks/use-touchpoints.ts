/**
 * Touchpoint query and mutation hooks.
 *
 * useCreateTouchpoint uses optimistic updates:
 *  - Immediately adds a placeholder touchpoint to the cache
 *  - Rolls back on failure
 *  - Invalidates on settle to sync with server
 *
 * useUpdateTouchpoint uses optimistic updates:
 *  - Immediately patches the cached touchpoint
 *  - Rolls back on failure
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
  updateTouchpoint,
  deleteTouchpoint,
} from "@/lib/api/touchpoints";
import { activityKeys } from "./use-activities";
import type {
  Touchpoint,
  TouchpointListResponse,
  TouchpointResponse,
  CreateTouchpointRequest,
  UpdateTouchpointRequest,
} from "@/lib/api/types";

// --- Query keys ---

export const touchpointKeys = {
  all: ["touchpoints"] as const,
  lists: () => [...touchpointKeys.all, "list"] as const,
  listByActivity: (activityId: string) =>
    [...touchpointKeys.lists(), { activityId }] as const,
  /** Last N days of touchpoints (for life-area viz weight). */
  recent: (sinceDays: number) =>
    [...touchpointKeys.all, "recent", sinceDays] as const,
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

/** Fetch touchpoints from the last N days (for life-area visualization weight). */
export function useRecentTouchpoints(sinceDays: number) {
  return useQuery<TouchpointListResponse, Error>({
    queryKey: touchpointKeys.recent(sinceDays),
    queryFn: () => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - sinceDays);
      return listTouchpoints({ since: d.toISOString(), limit: 300 });
    },
    staleTime: 60 * 1000,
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
      // Always re-sync from server (including recent-touchpoints for life-area viz)
      queryClient.invalidateQueries({ queryKey: touchpointKeys.all });
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}

// --- Update touchpoint mutation ---

interface UpdateTouchpointVars {
  id: string;
  activityId: string;
  body: UpdateTouchpointRequest;
}

/**
 * Update touchpoint note and/or timestamp with optimistic update.
 */
export function useUpdateTouchpoint() {
  const queryClient = useQueryClient();

  return useMutation<
    TouchpointResponse,
    Error,
    UpdateTouchpointVars,
    TouchpointSnapshot
  >({
    mutationFn: ({ id, body }) => updateTouchpoint(id, body),

    onMutate: async ({ id, activityId, body }) => {
      const tpKey = touchpointKeys.listByActivity(activityId);
      await queryClient.cancelQueries({ queryKey: tpKey });
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });

      const previousTouchpoints =
        queryClient.getQueryData<TouchpointListResponse>(tpKey);
      const previousActivityList =
        queryClient.getQueryData(activityKeys.lists());

      // Optimistically patch the touchpoint in the list
      queryClient.setQueryData<TouchpointListResponse>(tpKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((tp: Touchpoint) =>
            tp.id === id ? { ...tp, ...body } : tp
          ),
        };
      });

      return { previousTouchpoints, previousActivityList };
    },

    onError: (_err, variables, context) => {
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
      queryClient.invalidateQueries({ queryKey: touchpointKeys.all });
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}

// --- Delete touchpoint mutation ---

interface DeleteTouchpointVars {
  id: string;
  activityId: string;
}

/**
 * Delete a touchpoint with optimistic update.
 * Removes the touchpoint from the list and invalidates activity detail (lastTouchedAt).
 */
export function useDeleteTouchpoint() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, DeleteTouchpointVars, TouchpointSnapshot>({
    mutationFn: ({ id }) => deleteTouchpoint(id),

    onMutate: async ({ id, activityId }) => {
      const tpKey = touchpointKeys.listByActivity(activityId);
      await queryClient.cancelQueries({ queryKey: tpKey });
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });

      const previousTouchpoints =
        queryClient.getQueryData<TouchpointListResponse>(tpKey);
      const previousActivityList =
        queryClient.getQueryData(activityKeys.lists());

      queryClient.setQueryData<TouchpointListResponse>(tpKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.filter((tp: Touchpoint) => tp.id !== id),
          meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) },
        };
      });

      return { previousTouchpoints, previousActivityList };
    },

    onError: (_err, variables, context) => {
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
      queryClient.invalidateQueries({ queryKey: touchpointKeys.all });
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}
