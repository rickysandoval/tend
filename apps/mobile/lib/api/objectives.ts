/**
 * Objective API functions — typed wrappers around apiFetch.
 * Each function maps 1:1 to an OpenAPI endpoint.
 */

import { apiFetch } from "../api-client";
import type {
  ObjectiveListResponse,
  ObjectiveResponse,
  CreateObjectiveRequest,
  UpdateObjectiveRequest,
} from "./types";

export interface ListObjectivesParams {
  threadId?: string;
  status?: "open" | "completed" | "archived";
  limit?: number;
  offset?: number;
}

/** GET /objectives — list with optional threadId filter + pagination */
export function listObjectives(
  params?: ListObjectivesParams
): Promise<ObjectiveListResponse> {
  return apiFetch<ObjectiveListResponse>("/objectives", {
    params: params as Record<string, string | number | undefined>,
  });
}

/** GET /objectives/:id — single objective by ID */
export function getObjective(id: string): Promise<ObjectiveResponse> {
  return apiFetch<ObjectiveResponse>(`/objectives/${id}`);
}

/** POST /objectives — create a new objective */
export function createObjective(
  body: CreateObjectiveRequest
): Promise<ObjectiveResponse> {
  return apiFetch<ObjectiveResponse>("/objectives", {
    method: "POST",
    body,
  });
}

/** PATCH /objectives/:id — update objective fields (label, status) */
export function updateObjective(
  id: string,
  body: UpdateObjectiveRequest
): Promise<ObjectiveResponse> {
  return apiFetch<ObjectiveResponse>(`/objectives/${id}`, {
    method: "PATCH",
    body,
  });
}

/** DELETE /objectives/:id — delete an objective */
export function deleteObjective(id: string): Promise<void> {
  return apiFetch<void>(`/objectives/${id}`, {
    method: "DELETE",
  });
}
