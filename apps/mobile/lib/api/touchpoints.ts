/**
 * Touchpoint API functions — typed wrappers around apiFetch.
 * Note and timestamp can be edited via PATCH. Touchpoints can be deleted (ADR-0009 amendment).
 */

import { apiFetch } from "../api-client";
import type {
  TouchpointListResponse,
  TouchpointResponse,
  CreateTouchpointRequest,
  UpdateTouchpointRequest,
} from "./types";

/** GET /touchpoints?activityId=... — list touchpoints for an activity */
export function listTouchpoints(
  activityId?: string
): Promise<TouchpointListResponse> {
  return apiFetch<TouchpointListResponse>("/touchpoints", {
    params: activityId ? { activityId } : undefined,
  });
}

/** GET /touchpoints/:id — single touchpoint by ID */
export function getTouchpoint(id: string): Promise<TouchpointResponse> {
  return apiFetch<TouchpointResponse>(`/touchpoints/${id}`);
}

/** POST /touchpoints — create a new touchpoint */
export function createTouchpoint(
  body: CreateTouchpointRequest
): Promise<TouchpointResponse> {
  return apiFetch<TouchpointResponse>("/touchpoints", {
    method: "POST",
    body,
  });
}

/** PATCH /touchpoints/:id — update note and/or timestamp */
export function updateTouchpoint(
  id: string,
  body: UpdateTouchpointRequest
): Promise<TouchpointResponse> {
  return apiFetch<TouchpointResponse>(`/touchpoints/${id}`, {
    method: "PATCH",
    body,
  });
}

/** DELETE /touchpoints/:id — remove touchpoint. Activity lastTouchedAt is recomputed server-side. */
export function deleteTouchpoint(id: string): Promise<void> {
  return apiFetch<void>(`/touchpoints/${id}`, { method: "DELETE" });
}
