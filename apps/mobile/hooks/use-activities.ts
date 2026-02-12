/**
 * Activity query and mutation hooks.
 *
 * Design:
 *  - Queries derive active/shelf/all views from canonical server state.
 *  - Mutations use optimistic updates where beneficial (transitions).
 *  - No duplicated derived state — filtering happens via query params.
 *  - Failed mutations roll back to previous cache state.
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import {
  listActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  transitionActivity,
} from "@/lib/api/activities";
import type {
  Activity,
  ActivityState,
  ActivityListResponse,
  ActivityResponse,
  CreateActivityRequest,
  UpdateActivityRequest,
  TransitionActivityRequest,
  ListActivitiesParams,
} from "@/lib/api/types";

// --- Query keys ---

export const activityKeys = {
  all: ["activities"] as const,
  lists: () => [...activityKeys.all, "list"] as const,
  list: (params?: ListActivitiesParams) =>
    [...activityKeys.lists(), params ?? {}] as const,
  details: () => [...activityKeys.all, "detail"] as const,
  detail: (id: string) => [...activityKeys.details(), id] as const,
};

// --- Query hooks ---

/**
 * Fetch activities with optional state filter.
 * Use `state` param to get only active or shelf items.
 *
 * Example:
 *   useActivities({ state: "active" })  → Overview screen
 *   useActivities({ state: "idea" })    → Shelf screen
 *   useActivities()                      → All activities
 */
export function useActivities(
  params?: ListActivitiesParams,
  options?: Omit<
    UseQueryOptions<ActivityListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ActivityListResponse, Error>({
    queryKey: activityKeys.list(params),
    queryFn: () => listActivities(params),
    ...options,
  });
}

/** Fetch a single activity by ID. */
export function useActivity(
  id: string,
  options?: Omit<
    UseQueryOptions<ActivityResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ActivityResponse, Error>({
    queryKey: activityKeys.detail(id),
    queryFn: () => getActivity(id),
    enabled: !!id,
    ...options,
  });
}

// --- Convenience derived hooks ---

/** Active activities only — for the Overview screen. */
export function useActiveActivities(
  options?: Omit<
    UseQueryOptions<ActivityListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useActivities({ state: "active" }, options);
}

/** Shelf/idea activities only — for the Shelf screen. */
export function useShelfActivities(
  options?: Omit<
    UseQueryOptions<ActivityListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useActivities({ state: "idea" }, options);
}

// --- Mutation hooks ---

/**
 * Create a new activity with optimistic insert.
 *
 * Optimistically:
 *  - Adds the activity to the relevant state-filtered list
 *  - Uses a placeholder ID (replaced on server sync)
 *
 * On error:
 *  - Rolls back to previous cache state
 *
 * On settle:
 *  - Re-fetches all lists to sync with server
 */
interface CreateSnapshot {
  previousLists: Map<string, ActivityListResponse | undefined>;
}

export function useCreateActivity() {
  const queryClient = useQueryClient();

  return useMutation<ActivityResponse, Error, CreateActivityRequest, CreateSnapshot>({
    mutationFn: createActivity,

    onMutate: async (variables) => {
      // Cancel in-flight list queries
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });

      // Snapshot current lists for rollback
      const previousLists = new Map<string, ActivityListResponse | undefined>();
      const states: (ActivityState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = activityKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ActivityListResponse>(key)
        );
      }

      // Optimistic placeholder activity
      const now = new Date().toISOString();
      const optimisticActivity: Activity = {
        id: `optimistic-${Date.now()}`,
        userId: "",
        name: variables.name,
        category: variables.category,
        lifeAreaId: variables.lifeAreaId,
        state: variables.state,
        lastTouchedAt: undefined,
        gentleIntervalDays: variables.gentleIntervalDays ?? 7,
        createdAt: now,
        updatedAt: now,
      };

      // Add to the matching state-filtered list and the "all" list
      for (const state of states) {
        if (state !== undefined && state !== variables.state) continue;
        const key = activityKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ActivityListResponse>(key, (old) => {
          if (!old) {
            return {
              data: [optimisticActivity],
              meta: { limit: 50, offset: 0, total: 1 },
            };
          }
          return {
            data: [optimisticActivity, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 },
          };
        });
      }

      return { previousLists };
    },

    onError: (_err, _variables, context) => {
      // Rollback all lists
      if (context?.previousLists) {
        for (const [keyStr, data] of context.previousLists) {
          const key = JSON.parse(keyStr) as readonly unknown[];
          if (data !== undefined) {
            queryClient.setQueryData(key, data);
          }
        }
      }
    },

    onSettled: () => {
      // Always re-sync from server
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
    },
  });
}

/**
 * Update an activity with optimistic update and rollback.
 *
 * Optimistically:
 *  - Updates the activity in the detail cache
 *  - Updates the activity in relevant list caches
 *
 * On error:
 *  - Rolls back to previous cache state
 *
 * On settle:
 *  - Re-fetches to sync with server
 */
interface UpdateSnapshot {
  previousDetail: ActivityResponse | undefined;
  previousLists: Map<string, ActivityListResponse | undefined>;
}

export function useUpdateActivity() {
  const queryClient = useQueryClient();

  return useMutation<
    ActivityResponse,
    Error,
    { id: string; body: UpdateActivityRequest },
    UpdateSnapshot
  >({
    mutationFn: ({ id, body }) => updateActivity(id, body),

    onMutate: async (variables) => {
      await queryClient.cancelQueries({
        queryKey: activityKeys.detail(variables.id),
      });
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });

      // Snapshot detail
      const previousDetail = queryClient.getQueryData<ActivityResponse>(
        activityKeys.detail(variables.id)
      );

      // Snapshot lists
      const previousLists = new Map<string, ActivityListResponse | undefined>();
      const states: (ActivityState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = activityKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ActivityListResponse>(key)
        );
      }

      // Sanitize body: convert null to undefined for Activity-compatible spreading
      const optimisticBody: Partial<Activity> = {};
      if (variables.body.name !== undefined) optimisticBody.name = variables.body.name;
      if (variables.body.category !== undefined) optimisticBody.category = variables.body.category;
      if (variables.body.lifeAreaId !== undefined) {
        optimisticBody.lifeAreaId = variables.body.lifeAreaId ?? undefined;
      }
      if (variables.body.gentleIntervalDays !== undefined) {
        optimisticBody.gentleIntervalDays = variables.body.gentleIntervalDays;
      }

      // Optimistically update detail
      if (previousDetail) {
        queryClient.setQueryData<ActivityResponse>(
          activityKeys.detail(variables.id),
          {
            data: { ...previousDetail.data, ...optimisticBody },
          }
        );
      }

      // Optimistically update in lists
      for (const state of states) {
        const key = activityKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ActivityListResponse>(key, (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((a) =>
              a.id === variables.id ? { ...a, ...optimisticBody } : a
            ),
          };
        });
      }

      return { previousDetail, previousLists };
    },

    onError: (_err, variables, context) => {
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          activityKeys.detail(variables.id),
          context.previousDetail
        );
      }
      if (context?.previousLists) {
        for (const [keyStr, data] of context.previousLists) {
          const key = JSON.parse(keyStr) as readonly unknown[];
          if (data !== undefined) {
            queryClient.setQueryData(key, data);
          }
        }
      }
    },

    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.id),
      });
    },
  });
}

/** Delete an activity. Invalidates all activity lists on success. */
export function useDeleteActivity() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: deleteActivity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
    },
  });
}

/**
 * Transition an activity's state with optimistic update.
 *
 * Optimistically:
 *  - Removes the activity from its current state-filtered list
 *  - Updates the activity detail cache with the new state
 *
 * On error:
 *  - Rolls back to previous cache state
 *
 * On settle:
 *  - Re-fetches all lists to sync with server
 */
interface TransitionSnapshot {
  previousLists: Map<string, ActivityListResponse | undefined>;
  previousDetail: ActivityResponse | undefined;
}

export function useTransitionActivity() {
  const queryClient = useQueryClient();

  return useMutation<
    ActivityResponse,
    Error,
    { id: string; body: TransitionActivityRequest },
    TransitionSnapshot
  >({
    mutationFn: ({ id, body }) => transitionActivity(id, body),

    onMutate: async (variables) => {
      // Cancel in-flight queries
      await queryClient.cancelQueries({ queryKey: activityKeys.lists() });
      await queryClient.cancelQueries({
        queryKey: activityKeys.detail(variables.id),
      });

      // Snapshot current state-filtered lists for rollback
      const previousLists = new Map<string, ActivityListResponse | undefined>();
      const states: (ActivityState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = activityKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ActivityListResponse>(key)
        );
      }

      // Snapshot detail
      const previousDetail = queryClient.getQueryData<ActivityResponse>(
        activityKeys.detail(variables.id)
      );

      // Optimistically remove from current list and update detail
      // We can't easily add to the target list without the full activity data,
      // but removing from the source list gives instant visual feedback
      for (const state of states) {
        const key = activityKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ActivityListResponse>(key, (old) => {
          if (!old) return old;
          return {
            data: old.data.filter((a) => a.id !== variables.id),
            meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) },
          };
        });
      }

      // Optimistically update the detail cache
      if (previousDetail) {
        queryClient.setQueryData<ActivityResponse>(
          activityKeys.detail(variables.id),
          {
            data: {
              ...previousDetail.data,
              state: variables.body.toState,
            },
          }
        );
      }

      return { previousLists, previousDetail };
    },

    onError: (_err, variables, context) => {
      // Rollback all lists
      if (context?.previousLists) {
        for (const [keyStr, data] of context.previousLists) {
          const key = JSON.parse(keyStr) as readonly unknown[];
          if (data !== undefined) {
            queryClient.setQueryData(key, data);
          }
        }
      }
      // Rollback detail
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          activityKeys.detail(variables.id),
          context.previousDetail
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      // Always re-sync from server
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.id),
      });
    },
  });
}
