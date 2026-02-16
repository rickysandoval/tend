/**
 * Lightweight HTTP client for the Tend API.
 *
 * Responsibilities:
 *  - Base URL management
 *  - Auth header injection
 *  - Typed JSON request/response
 *  - Consistent error extraction
 *
 * Auth token is set externally (e.g. after login).
 * For MVP, the token is stored in module state.
 */

import Constants from "expo-constants";
import type { ErrorResponse } from "./api/types";
import { resolveLocalhostUrl } from "./dev-host";

// Default to local dev API; override via app.json extra or env
const DEFAULT_API_URL = "http://localhost:3001";

function getApiBaseUrl(): string {
  const extra = Constants.expoConfig?.extra;
  if (extra && typeof extra === "object" && "apiUrl" in extra) {
    return extra.apiUrl as string;
  }
  return DEFAULT_API_URL;
}

/** Base URL resolved for device (localhost → dev machine LAN IP in Expo Go). */
export function getResolvedApiBaseUrl(): string {
  return resolveLocalhostUrl(getApiBaseUrl());
}

// --- Auth token management ---

let _authToken: string | null = null;

/** Callback invoked when the API returns 401, signaling the token is stale. */
let _onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  _authToken = token;
}

export function getAuthToken(): string | null {
  return _authToken;
}

/**
 * Register a handler for 401 responses (e.g. trigger session refresh or sign-out).
 * Returns an unsubscribe function.
 */
export function onUnauthorized(handler: () => void): () => void {
  _onUnauthorized = handler;
  return () => {
    if (_onUnauthorized === handler) {
      _onUnauthorized = null;
    }
  };
}

// --- API Error class ---

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(status: number, body: ErrorResponse) {
    super(body.error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

// --- Core fetch wrapper ---

interface RequestOptions {
  method?: string;
  body?: unknown;
  params?: Record<string, string | number | undefined>;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, params } = options;
  const baseUrl = getResolvedApiBaseUrl();

  // Build URL with query params
  let url = `${baseUrl}${path}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        searchParams.set(key, String(value));
      }
    }
    const qs = searchParams.toString();
    if (qs) {
      url += `?${qs}`;
    }
  }

  // Build headers
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (_authToken) {
    headers["Authorization"] = `Bearer ${_authToken}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Handle no-content responses (e.g. 204)
  if (response.status === 204) {
    return undefined as T;
  }

  const json = await response.json();

  if (!response.ok) {
    // If the API says our token is invalid, notify the auth layer so it can
    // refresh the session or sign the user out instead of silently failing.
    if (response.status === 401 && _authToken && _onUnauthorized) {
      _onUnauthorized();
    }
    throw new ApiError(response.status, json as ErrorResponse);
  }

  return json as T;
}
