/**
 * Touchpoint API functions — typed wrappers around apiFetch.
 * Touchpoints are append-only for existence (no delete).
 * Note and timestamp can be edited via PATCH.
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
