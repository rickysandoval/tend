/**
 * Fitbit API functions — maps to the /fitbit/* endpoints.
 */

import { apiFetch } from "../api-client";

export type FitbitOAuthPlatform = "native" | "web";

export interface FitbitStatusResponse {
  connected: boolean;
  fitbitUserId?: string;
  lastSyncedAt?: string;
  targetActivityId?: string;
}

export interface FitbitConsentUrlResponse {
  url: string;
}

export interface FitbitIntegrationResponse {
  targetActivityId: string;
  lastSyncedAt?: string;
}

export interface FitbitSyncResponse {
  synced: number;
  alreadyImported: number;
  lastSyncedAt: string;
}

/** GET /fitbit/consent-url */
export function getFitbitConsentUrl(
  platform: FitbitOAuthPlatform
): Promise<FitbitConsentUrlResponse> {
  const params = new URLSearchParams({ platform });
  return apiFetch<FitbitConsentUrlResponse>(`/fitbit/consent-url?${params.toString()}`);
}

/** POST /fitbit/callback — exchange auth code for tokens */
export function submitFitbitCallback(
  code: string,
  state: string,
  platform: FitbitOAuthPlatform
): Promise<FitbitStatusResponse> {
  return apiFetch<FitbitStatusResponse>("/fitbit/callback", {
    method: "POST",
    body: { code, state, platform },
  });
}

/** GET /fitbit/status */
export function getFitbitStatus(): Promise<FitbitStatusResponse> {
  return apiFetch<FitbitStatusResponse>("/fitbit/status");
}

/** POST /fitbit/disconnect */
export function disconnectFitbit(): Promise<{ connected: boolean }> {
  return apiFetch<{ connected: boolean }>("/fitbit/disconnect", {
    method: "POST",
  });
}

/** GET /fitbit/integration */
export function getFitbitIntegration(): Promise<FitbitIntegrationResponse> {
  return apiFetch<FitbitIntegrationResponse>("/fitbit/integration");
}

/** PUT /fitbit/integration */
export function updateFitbitIntegration(
  targetActivityId: string
): Promise<FitbitIntegrationResponse> {
  return apiFetch<FitbitIntegrationResponse>("/fitbit/integration", {
    method: "PUT",
    body: { targetActivityId },
  });
}

/** POST /fitbit/sync */
export function syncFitbit(): Promise<FitbitSyncResponse> {
  return apiFetch<FitbitSyncResponse>("/fitbit/sync", {
    method: "POST",
  });
}
