/**
 * Thread API functions — typed wrappers around apiFetch.
 * Each function maps 1:1 to an OpenAPI endpoint.
 */

import { apiFetch } from "../api-client";
import type {
  ThreadListResponse,
  ThreadResponse,
  CreateThreadRequest,
  UpdateThreadRequest,
  TransitionThreadRequest,
  ListThreadsParams,
} from "./types";

/** GET /threads — list with optional state filter + pagination */
export function listThreads(
  params?: ListThreadsParams
): Promise<ThreadListResponse> {
  return apiFetch<ThreadListResponse>("/threads", {
    params: params as Record<string, string | number | undefined>,
  });
}

/** GET /threads/:id — single thread by ID */
export function getThread(id: string): Promise<ThreadResponse> {
  return apiFetch<ThreadResponse>(`/threads/${id}`);
}

/** POST /threads — create a new thread */
export function createThread(
  body: CreateThreadRequest
): Promise<ThreadResponse> {
  return apiFetch<ThreadResponse>("/threads", {
    method: "POST",
    body,
  });
}

/** PATCH /threads/:id — update thread fields */
export function updateThread(
  id: string,
  body: UpdateThreadRequest
): Promise<ThreadResponse> {
  return apiFetch<ThreadResponse>(`/threads/${id}`, {
    method: "PATCH",
    body,
  });
}

/** DELETE /threads/:id — delete a thread */
export function deleteThread(id: string): Promise<void> {
  return apiFetch<void>(`/threads/${id}`, {
    method: "DELETE",
  });
}

/** POST /threads/:id/transitions — transition thread state */
export function transitionThread(
  id: string,
  body: TransitionThreadRequest
): Promise<ThreadResponse> {
  return apiFetch<ThreadResponse>(`/threads/${id}/transitions`, {
    method: "POST",
    body,
  });
}
