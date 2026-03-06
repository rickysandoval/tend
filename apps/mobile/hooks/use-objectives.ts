/**
 * Objective query and mutation hooks.
 *
 * Design:
 *  - Objectives are always scoped to a thread.
 *  - Status transitions use optimistic updates for instant UI feedback.
 *  - Failed mutations roll back to previous cache state.
 *  - Mutations invalidate relevant caches including parent thread detail.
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
import { threadKeys } from "./use-threads";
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
  listByThread: (threadId: string) =>
    [...objectiveKeys.lists(), { threadId }] as const,
};

// --- Query hooks ---

/** Fetch objectives for a specific thread. */
export function useObjectives(
  threadId: string,
  options?: Omit<
    UseQueryOptions<ObjectiveListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ObjectiveListResponse, Error>({
    queryKey: objectiveKeys.listByThread(threadId),
    queryFn: () => listObjectives({ threadId }),
    enabled: !!threadId,
    ...options,
  });
}

export const openObjectivesKey = [...objectiveKeys.all, "open"] as const;

/** Fetch all open objectives (for Objectives screen and Overview count). */
export function useOpenObjectives(
  options?: Omit<
    UseQueryOptions<ObjectiveListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ObjectiveListResponse, Error>({
    queryKey: openObjectivesKey,
    queryFn: () => listObjectives({ status: "open", limit: 100 }),
    ...options,
  });
}

// --- Mutation hooks ---

/** Create a new objective. Invalidates objective and thread caches. */
export function useCreateObjective() {
  const queryClient = useQueryClient();

  return useMutation<ObjectiveResponse, Error, CreateObjectiveRequest>({
    mutationFn: createObjective,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({ queryKey: openObjectivesKey });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.threadId),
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
    { id: string; threadId: string; body: UpdateObjectiveRequest },
    ObjectiveUpdateSnapshot
  >({
    mutationFn: ({ id, body }) => updateObjective(id, body),

    onMutate: async (variables) => {
      const key = objectiveKeys.listByThread(variables.threadId);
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
              ...(variables.body.target !== undefined
                ? { target: variables.body.target || undefined }
                : {}),
              ...(variables.body.sortOrder !== undefined
                ? { sortOrder: variables.body.sortOrder }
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
          objectiveKeys.listByThread(variables.threadId),
          context.previousObjectives
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({ queryKey: openObjectivesKey });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.threadId),
      });
      // Completing or un-completing an objective creates/removes a touchpoint server-side.
      // Invalidate all touchpoint queries (covers listByThread, recent viz, and review timeline).
      if (variables.body.status !== undefined) {
        queryClient.invalidateQueries({ queryKey: touchpointKeys.all });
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
    { id: string; threadId: string },
    DeleteObjectiveSnapshot
  >({
    mutationFn: ({ id }) => deleteObjective(id),
    onMutate: async (variables) => {
      const key = objectiveKeys.listByThread(variables.threadId);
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
          objectiveKeys.listByThread(variables.threadId),
          context.previousObjectives
        );
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: objectiveKeys.lists() });
      queryClient.invalidateQueries({ queryKey: openObjectivesKey });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.threadId),
      });
    },
  });
}
