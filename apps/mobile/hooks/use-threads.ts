/**
 * Thread query and mutation hooks.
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
  listThreads,
  getThread,
  createThread,
  updateThread,
  deleteThread,
  transitionThread,
  mergeThreads,
} from "@/lib/api/threads";
import type {
  Thread,
  ThreadState,
  ThreadListResponse,
  ThreadResponse,
  CreateThreadRequest,
  UpdateThreadRequest,
  TransitionThreadRequest,
  MergeThreadsRequest,
  ListThreadsParams,
} from "@/lib/api/types";

// --- Query keys ---

export const threadKeys = {
  all: ["threads"] as const,
  lists: () => [...threadKeys.all, "list"] as const,
  list: (params?: ListThreadsParams) =>
    [...threadKeys.lists(), params ?? {}] as const,
  details: () => [...threadKeys.all, "detail"] as const,
  detail: (id: string) => [...threadKeys.details(), id] as const,
};

// --- Query hooks ---

/**
 * Fetch threads with optional state filter.
 * Use `state` param to get only active or shelf items.
 */
export function useThreads(
  params?: ListThreadsParams,
  options?: Omit<
    UseQueryOptions<ThreadListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ThreadListResponse, Error>({
    queryKey: threadKeys.list(params),
    queryFn: () => listThreads(params),
    ...options,
  });
}

/** Fetch a single thread by ID. */
export function useThread(
  id: string,
  options?: Omit<
    UseQueryOptions<ThreadResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<ThreadResponse, Error>({
    queryKey: threadKeys.detail(id),
    queryFn: () => getThread(id),
    enabled: !!id,
    ...options,
  });
}

// --- Convenience derived hooks ---

/** Active threads only — for the Overview screen. */
export function useActiveThreads(
  options?: Omit<
    UseQueryOptions<ThreadListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useThreads({ state: "active", limit: 100 }, options);
}

/** Shelf/idea threads only — for the Shelf screen. */
export function useShelfThreads(
  options?: Omit<
    UseQueryOptions<ThreadListResponse, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useThreads({ state: "idea", limit: 100 }, options);
}

// --- Mutation hooks ---

interface CreateSnapshot {
  previousLists: Map<string, ThreadListResponse | undefined>;
}

export function useCreateThread() {
  const queryClient = useQueryClient();

  return useMutation<ThreadResponse, Error, CreateThreadRequest, CreateSnapshot>({
    mutationFn: createThread,

    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: threadKeys.lists() });

      const previousLists = new Map<string, ThreadListResponse | undefined>();
      const states: (ThreadState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = threadKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ThreadListResponse>(key)
        );
      }

      const now = new Date().toISOString();
      const optimisticThread: Thread = {
        id: `optimistic-${Date.now()}`,
        userId: "",
        name: variables.name,
        lifeAreaId: variables.lifeAreaId,
        state: variables.state,
        lastTouchedAt: undefined,
        gentleIntervalDays: variables.gentleIntervalDays ?? 7,
        createdAt: now,
        updatedAt: now,
      };

      for (const state of states) {
        if (state !== undefined && state !== variables.state) continue;
        const key = threadKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ThreadListResponse>(key, (old) => {
          if (!old) {
            return {
              data: [optimisticThread],
              meta: { limit: 50, offset: 0, total: 1 },
            };
          }
          return {
            data: [optimisticThread, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 },
          };
        });
      }

      return { previousLists };
    },

    onError: (_err, _variables, context) => {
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
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
    },
  });
}

interface UpdateSnapshot {
  previousDetail: ThreadResponse | undefined;
  previousLists: Map<string, ThreadListResponse | undefined>;
}

export function useUpdateThread() {
  const queryClient = useQueryClient();

  return useMutation<
    ThreadResponse,
    Error,
    { id: string; body: UpdateThreadRequest },
    UpdateSnapshot
  >({
    mutationFn: ({ id, body }) => updateThread(id, body),

    onMutate: async (variables) => {
      await queryClient.cancelQueries({
        queryKey: threadKeys.detail(variables.id),
      });
      await queryClient.cancelQueries({ queryKey: threadKeys.lists() });

      const previousDetail = queryClient.getQueryData<ThreadResponse>(
        threadKeys.detail(variables.id)
      );

      const previousLists = new Map<string, ThreadListResponse | undefined>();
      const states: (ThreadState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = threadKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ThreadListResponse>(key)
        );
      }

      const optimisticBody: Partial<Thread> = {};
      if (variables.body.name !== undefined) optimisticBody.name = variables.body.name;
      if (variables.body.lifeAreaId !== undefined) {
        optimisticBody.lifeAreaId = variables.body.lifeAreaId ?? undefined;
      }
      if (variables.body.gentleIntervalDays !== undefined) {
        optimisticBody.gentleIntervalDays = variables.body.gentleIntervalDays;
      }

      if (previousDetail) {
        queryClient.setQueryData<ThreadResponse>(
          threadKeys.detail(variables.id),
          {
            data: { ...previousDetail.data, ...optimisticBody },
          }
        );
      }

      for (const state of states) {
        const key = threadKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ThreadListResponse>(key, (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((t) =>
              t.id === variables.id ? { ...t, ...optimisticBody } : t
            ),
          };
        });
      }

      return { previousDetail, previousLists };
    },

    onError: (_err, variables, context) => {
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          threadKeys.detail(variables.id),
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
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.id),
      });
    },
  });
}

export function useDeleteThread() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: deleteThread,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      // Deleting a thread removes its touchpoints and objectives server-side.
      // Use root keys to avoid circular imports with use-touchpoints / use-objectives.
      queryClient.invalidateQueries({ queryKey: ["touchpoints"] });
      queryClient.invalidateQueries({ queryKey: ["objectives"] });
    },
  });
}

interface TransitionSnapshot {
  previousLists: Map<string, ThreadListResponse | undefined>;
  previousDetail: ThreadResponse | undefined;
}

export function useTransitionThread() {
  const queryClient = useQueryClient();

  return useMutation<
    ThreadResponse,
    Error,
    { id: string; body: TransitionThreadRequest },
    TransitionSnapshot
  >({
    mutationFn: ({ id, body }) => transitionThread(id, body),

    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: threadKeys.lists() });
      await queryClient.cancelQueries({
        queryKey: threadKeys.detail(variables.id),
      });

      const previousLists = new Map<string, ThreadListResponse | undefined>();
      const states: (ThreadState | undefined)[] = ["active", "idea", "completed", "archived", undefined];
      for (const state of states) {
        const key = threadKeys.list(state ? { state } : undefined);
        previousLists.set(
          JSON.stringify(key),
          queryClient.getQueryData<ThreadListResponse>(key)
        );
      }

      const previousDetail = queryClient.getQueryData<ThreadResponse>(
        threadKeys.detail(variables.id)
      );

      for (const state of states) {
        const key = threadKeys.list(state ? { state } : undefined);
        queryClient.setQueryData<ThreadListResponse>(key, (old) => {
          if (!old) return old;
          return {
            data: old.data.filter((t) => t.id !== variables.id),
            meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) },
          };
        });
      }

      if (previousDetail) {
        queryClient.setQueryData<ThreadResponse>(
          threadKeys.detail(variables.id),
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
      if (context?.previousLists) {
        for (const [keyStr, data] of context.previousLists) {
          const key = JSON.parse(keyStr) as readonly unknown[];
          if (data !== undefined) {
            queryClient.setQueryData(key, data);
          }
        }
      }
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(
          threadKeys.detail(variables.id),
          context.previousDetail
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.id),
      });
    },
  });
}

export function useMergeThreads() {
  const queryClient = useQueryClient();

  return useMutation<
    ThreadResponse,
    Error,
    { targetId: string; body: MergeThreadsRequest }
  >({
    mutationFn: ({ targetId, body }) => mergeThreads(targetId, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: threadKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: threadKeys.detail(variables.targetId),
      });
      queryClient.invalidateQueries({ queryKey: ["touchpoints"] });
      queryClient.invalidateQueries({ queryKey: ["objectives"] });
    },
  });
}
