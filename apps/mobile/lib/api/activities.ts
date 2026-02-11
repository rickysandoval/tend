/**
 * Activity API functions — typed wrappers around apiFetch.
 * Each function maps 1:1 to an OpenAPI endpoint.
 */

import { apiFetch } from "../api-client";
import type {
  ActivityListResponse,
  ActivityResponse,
  CreateActivityRequest,
  UpdateActivityRequest,
  TransitionActivityRequest,
  ListActivitiesParams,
} from "./types";

/** GET /activities — list with optional state filter + pagination */
export function listActivities(
  params?: ListActivitiesParams
): Promise<ActivityListResponse> {
  return apiFetch<ActivityListResponse>("/activities", {
    params: params as Record<string, string | number | undefined>,
  });
}

/** GET /activities/:id — single activity by ID */
export function getActivity(id: string): Promise<ActivityResponse> {
  return apiFetch<ActivityResponse>(`/activities/${id}`);
}

/** POST /activities — create a new activity */
export function createActivity(
  body: CreateActivityRequest
): Promise<ActivityResponse> {
  return apiFetch<ActivityResponse>("/activities", {
    method: "POST",
    body,
  });
}

/** PATCH /activities/:id — update activity fields */
export function updateActivity(
  id: string,
  body: UpdateActivityRequest
): Promise<ActivityResponse> {
  return apiFetch<ActivityResponse>(`/activities/${id}`, {
    method: "PATCH",
    body,
  });
}

/** DELETE /activities/:id — delete an activity */
export function deleteActivity(id: string): Promise<void> {
  return apiFetch<void>(`/activities/${id}`, {
    method: "DELETE",
  });
}

/** POST /activities/:id/transitions — transition activity state */
export function transitionActivity(
  id: string,
  body: TransitionActivityRequest
): Promise<ActivityResponse> {
  return apiFetch<ActivityResponse>(`/activities/${id}/transitions`, {
    method: "POST",
    body,
  });
}
