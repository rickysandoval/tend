/**
 * Objective query and mutation hooks.
 *
 * Design:
 *  - Objectives are always scoped to an activity.
 *  - Status transitions use optimistic updates for instant UI feedback.
 *  - Failed mutations roll back to previous cache state.
 *  - Mutations invalidate relevant caches including parent activity detail.
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import {
  listObjectives,
  createObjective,
  updateObjective,
  deleteObjective,
  type ListObjectivesParams,
} from "@/lib/api/objectives";
import { activityKeys } from "./use-activities";
import { touchpointKeys } from "./use-touchpoints";
import type {
  ObjectiveListResponse,
  ObjectiveResponse,
  CreateObjectiveRequest,
  UpdateObjectiveRequest,
} from "@/lib/api/types";

// --- Query keys ---

export const objectiveKeys = {
  all: ["objectives"] as const,
  lists: () => [...objectiveKeys.all, "list"] as const,
  listByActivity: (activityId: string) =>
    [...objectiveKeys.lists(), { activityId }] as const,
};

// --- Query hooks ---

/** Fetch objectives for a specific activity. */
export function useObjectives(
  activityId: string,
  options?: Omit<
    UseQueryOptions<ObjectiveListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ObjectiveListResponse, Error>({
    queryKey: objectiveKeys.listByActivity(activityId),
    queryFn: () => listObjectives({ activityId }),
    enabled: !!activityId,
    ...options,
  });
}

// --- Mutation hooks ---

/** Create a new objective. Invalidates objective and activity caches. */
export function useCreateObjective() {
  const queryClient = useQueryClient();

  return useMutation<ObjectiveResponse, Error, CreateObjectiveRequest>({
    mutationFn: createObjective,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}

/**
 * Update an objective with optimistic status transition.
 *
 * Optimistically:
 *  - Updates the objective's status in the cached list
 *
 * On error:
 *  - Rolls back to previous cache state
 *
 * On settle:
 *  - Re-fetches to sync with server truth
 */
interface ObjectiveUpdateSnapshot {
  previousObjectives: ObjectiveListResponse | undefined;
}

export function useUpdateObjective() {
  const queryClient = useQueryClient();

  return useMutation<
    ObjectiveResponse,
    Error,
    { id: string; activityId: string; body: UpdateObjectiveRequest },
    ObjectiveUpdateSnapshot
  >({
    mutationFn: ({ id, body }) => updateObjective(id, body),

    onMutate: async (variables) => {
      const key = objectiveKeys.listByActivity(variables.activityId);
      await queryClient.cancelQueries({ queryKey: key });

      const previousObjectives =
        queryClient.getQueryData<ObjectiveListResponse>(key);

      // Optimistically update the objective in the cache
      queryClient.setQueryData<ObjectiveListResponse>(key, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((obj) => {
            if (obj.id !== variables.id) return obj;
            return {
              ...obj,
              ...(variables.body.label !== undefined
                ? { label: variables.body.label }
                : {}),
              ...(variables.body.status !== undefined
                ? {
                    status: variables.body.status,
                    completedAt:
                      variables.body.status === "completed"
                        ? new Date().toISOString()
                        : variables.body.status === "open"
                          ? undefined
                          : obj.completedAt,
                    archivedAt:
                      variables.body.status === "archived"
                        ? new Date().toISOString()
                        : variables.body.status === "open"
                          ? undefined
                          : obj.archivedAt,
                  }
                : {}),
            };
          }),
        };
      });

      return { previousObjectives };
    },

    onError: (_err, variables, context) => {
      if (context?.previousObjectives !== undefined) {
        queryClient.setQueryData(
          objectiveKeys.listByActivity(variables.activityId),
          context.previousObjectives
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
      // Completing or un-completing an objective creates/removes a touchpoint — refetch timeline
      if (variables.body.status !== undefined) {
        queryClient.invalidateQueries({
          queryKey: touchpointKeys.listByActivity(variables.activityId),
        });
      }
    },
  });
}

/**
 * Delete an objective with optimistic update and rollback on failure.
 */
interface DeleteObjectiveSnapshot {
  previousObjectives: ObjectiveListResponse | undefined;
}

export function useDeleteObjective() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { id: string; activityId: string },
    DeleteObjectiveSnapshot
  >({
    mutationFn: ({ id }) => deleteObjective(id),
    onMutate: async (variables) => {
      const key = objectiveKeys.listByActivity(variables.activityId);
      await queryClient.cancelQueries({ queryKey: key });
      const previousObjectives =
        queryClient.getQueryData<ObjectiveListResponse>(key);
      queryClient.setQueryData<ObjectiveListResponse>(key, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.filter((obj) => obj.id !== variables.id),
        };
      });
      return { previousObjectives };
    },
    onError: (_err, variables, context) => {
      if (context?.previousObjectives !== undefined) {
        queryClient.setQueryData(
          objectiveKeys.listByActivity(variables.activityId),
          context.previousObjectives
        );
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: activityKeys.detail(variables.activityId),
      });
    },
  });
}
