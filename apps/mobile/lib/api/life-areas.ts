/**
 * Life Area API functions — typed wrappers around apiFetch.
 * Each function maps 1:1 to an OpenAPI endpoint.
 */

import { apiFetch } from "../api-client";
import type {
  LifeAreaListResponse,
  LifeAreaResponse,
  CreateLifeAreaRequest,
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
