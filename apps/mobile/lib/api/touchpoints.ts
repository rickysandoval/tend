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

export interface ListTouchpointsParams {
  activityId?: string;
  /** Only touchpoints with timestamp >= since (ISO). Used e.g. for last N days. */
  since?: string;
  limit?: number;
  offset?: number;
}

/** GET /touchpoints — list touchpoints (optionally filtered by activity or time window). */
export function listTouchpoints(
  params?: ListTouchpointsParams | string
): Promise<TouchpointListResponse> {
  const resolved =
    typeof params === "string" ? { activityId: params } : params ?? {};
  const query: Record<string, string | number> = {};
  if (resolved.activityId) query.activityId = resolved.activityId;
  if (resolved.since) query.since = resolved.since;
  if (resolved.limit != null) query.limit = resolved.limit;
  if (resolved.offset != null) query.offset = resolved.offset;
  return apiFetch<TouchpointListResponse>("/touchpoints", {
    params: Object.keys(query).length ? query : undefined,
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
