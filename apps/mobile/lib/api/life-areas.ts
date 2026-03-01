/**
 * Life Area API functions — typed wrappers around apiFetch.
 * Each function maps 1:1 to an OpenAPI endpoint.
 */

import { apiFetch } from "../api-client";
import type {
  LifeAreaListResponse,
  LifeAreaResponse,
  CreateLifeAreaRequest,
  UpdateLifeAreaRequest,
} from "./types";

/** GET /life-areas — list life areas for current user */
export function listLifeAreas(): Promise<LifeAreaListResponse> {
  return apiFetch<LifeAreaListResponse>("/life-areas", {
    params: { limit: 100 },
  });
}

/** GET /life-areas/:id — single life area by ID */
export function getLifeArea(id: string): Promise<LifeAreaResponse> {
  return apiFetch<LifeAreaResponse>(`/life-areas/${id}`);
}

/** POST /life-areas — create (idempotent by name) */
export function createLifeArea(
  body: CreateLifeAreaRequest
): Promise<LifeAreaResponse> {
  return apiFetch<LifeAreaResponse>("/life-areas", {
    method: "POST",
    body,
  });
}

/** PATCH /life-areas/:id — update name and/or color */
export function updateLifeArea(
  id: string,
  body: UpdateLifeAreaRequest
): Promise<LifeAreaResponse> {
  return apiFetch<LifeAreaResponse>(`/life-areas/${id}`, {
    method: "PATCH",
    body,
  });
}

/** DELETE /life-areas/:id — delete life area (threads that referenced it become uncategorized) */
export function deleteLifeArea(id: string): Promise<void> {
  return apiFetch<void>(`/life-areas/${id}`, {
    method: "DELETE",
  });
}
