/**
 * Touchpoint API functions — typed wrappers around apiFetch.
 * Touchpoints are append-only (no update/delete on client side).
 */

import { apiFetch } from "../api-client";
import type {
  TouchpointListResponse,
  TouchpointResponse,
  CreateTouchpointRequest,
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
