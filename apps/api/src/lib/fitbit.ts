/**
 * Fitbit OAuth service — consent URL, token exchange, refresh, status, disconnect.
 *
 * Uses raw fetch to Fitbit's OAuth2 and API endpoints (no Fitbit SDK).
 * Mirrors the Google Calendar service pattern (ADR-0012, ADR-0016).
 *
 * Fitbit OAuth2 endpoints:
 *  - Authorization: https://www.fitbit.com/oauth2/authorize
 *  - Token exchange: https://api.fitbit.com/oauth2/token
 *  - API base: https://api.fitbit.com
 */

import { config } from "../config.js";
import { supabaseAdmin } from "./supabase.js";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const FITBIT_AUTH_URL = "https://www.fitbit.com/oauth2/authorize";
const FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token";
const FITBIT_SCOPE = "activity";
const FITBIT_STATE_TTL_MS = 10 * 60 * 1000;

// --- Types ---

interface FitbitTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
  user_id: string; // Fitbit user ID
}

interface StoredFitbitTokens {
  access_token: string;
  refresh_token: string;
  fitbit_user_id: string;
  expiry_date: string;
}

export interface FitbitStatus {
  connected: boolean;
  fitbitUserId?: string;
  lastSyncedAt?: string;
  targetActivityId?: string;
}

export type FitbitOAuthPlatform = "native" | "web";

interface FitbitOAuthStatePayload {
  u: string;
  r: string;
  t: number;
  n: string;
}

// --- Consent URL ---

function getFitbitStateSecret(): string {
  return `${config.supabase.jwtSecret}:fitbit-oauth-state`;
}

function signFitbitStatePayload(payloadB64: string): string {
  return createHmac("sha256", getFitbitStateSecret())
    .update(payloadB64)
    .digest("base64url");
}

/**
 * Creates a signed, short-lived Fitbit OAuth `state` token bound to a user.
 * Used to prevent OAuth CSRF/account-mixup attacks.
 */
export function createFitbitOAuthState(userId: string, redirectUri: string): string {
  const payload: FitbitOAuthStatePayload = {
    u: userId,
    r: redirectUri,
    t: Date.now(),
    n: randomBytes(8).toString("hex"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signFitbitStatePayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

/**
 * Verifies a Fitbit OAuth `state` token against expected user and signature.
 */
export function verifyFitbitOAuthState(
  userId: string,
  state: string,
  redirectUri: string
): boolean {
  const [payloadB64, signature] = state.split(".");
  if (!payloadB64 || !signature) return false;

  const expectedSignature = signFitbitStatePayload(payloadB64);
  const receivedBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (receivedBuf.length !== expectedBuf.length) return false;
  if (!timingSafeEqual(receivedBuf, expectedBuf)) return false;

  let payload: FitbitOAuthStatePayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as FitbitOAuthStatePayload;
  } catch {
    return false;
  }

  if (payload.u !== userId) return false;
  if (payload.r !== redirectUri) return false;
  if (typeof payload.t !== "number" || !Number.isFinite(payload.t)) return false;
  if (typeof payload.n !== "string" || payload.n.length < 8) return false;

  const ageMs = Date.now() - payload.t;
  if (ageMs < -5_000) return false;
  if (ageMs > FITBIT_STATE_TTL_MS) return false;
  return true;
}

/**
 * Build the Fitbit OAuth2 consent URL.
 * Uses Authorization Code Grant flow with activity scope.
 */
export function resolveFitbitRedirectUri(platform: FitbitOAuthPlatform): string {
  if (platform === "web") return config.fitbit.redirectUriWeb;
  return config.fitbit.redirectUriNative;
}

/**
 * Build the Fitbit OAuth2 consent URL.
 * Uses Authorization Code Grant flow with activity scope.
 */
export function buildFitbitConsentUrl(
  userId: string,
  platform: FitbitOAuthPlatform
): string {
  const redirectUri = resolveFitbitRedirectUri(platform);
  const state = createFitbitOAuthState(userId, redirectUri);
  const params = new URLSearchParams({
    client_id: config.fitbit.clientId,
    response_type: "code",
    scope: FITBIT_SCOPE,
    redirect_uri: redirectUri,
    state,
  });
  return `${FITBIT_AUTH_URL}?${params.toString()}`;
}

// --- Token exchange ---

/**
 * Exchange an authorization code for Fitbit tokens.
 * Stores the tokens in the database for the given user.
 */
export async function exchangeFitbitCodeForTokens(
  userId: string,
  code: string,
  redirectUri: string
): Promise<void> {
  const basicAuth = Buffer.from(
    `${config.fitbit.clientId}:${config.fitbit.clientSecret}`
  ).toString("base64");

  const response = await fetch(FITBIT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Fitbit token exchange failed: ${errorText}`);
  }

  const data = (await response.json()) as FitbitTokenResponse;
  const expiry = new Date(Date.now() + data.expires_in * 1000).toISOString();

  // Upsert tokens (one row per user)
  const { error } = await supabaseAdmin
    .from("fitbit_tokens")
    .upsert(
      {
        user_id: userId,
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        fitbit_user_id: data.user_id,
        scope: data.scope,
        token_type: data.token_type,
        expiry_date: expiry,
      },
      { onConflict: "user_id" }
    );

  if (error) {
    throw new Error(`Failed to store Fitbit tokens: ${error.message}`);
  }
}

// --- Token refresh ---

/** Optional logger for diagnostics (e.g. request.log from Fastify). */
export type FitbitLogger = { error: (msg: string, ...args: unknown[]) => void };

/**
 * Refresh an expired Fitbit access token using the stored refresh token.
 * Returns the new access token, or null if refresh fails.
 * When refresh fails, logs status and body when logger is provided.
 */
async function refreshFitbitAccessToken(
  userId: string,
  refreshToken: string,
  logger?: FitbitLogger
): Promise<string | null> {
  const basicAuth = Buffer.from(
    `${config.fitbit.clientId}:${config.fitbit.clientSecret}`
  ).toString("base64");

  const response = await fetch(FITBIT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    logger?.error(
      "Fitbit token refresh failed: status=%s body=%s userId=%s",
      response.status,
      body,
      userId
    );
    return null;
  }

  const data = (await response.json()) as FitbitTokenResponse;
  const expiry = new Date(Date.now() + data.expires_in * 1000).toISOString();

  await supabaseAdmin
    .from("fitbit_tokens")
    .update({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expiry_date: expiry,
    })
    .eq("user_id", userId);

  return data.access_token;
}

// --- Token retrieval ---

/**
 * Get a valid Fitbit access token for the user.
 * Automatically refreshes if expired.
 * Returns null if no tokens are stored or refresh fails.
 * When no tokens exist, logs once when logger is provided.
 */
export async function getValidFitbitAccessToken(
  userId: string,
  logger?: FitbitLogger
): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("fitbit_tokens")
    .select("access_token, refresh_token, fitbit_user_id, expiry_date")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    logger?.error(
      "Fitbit tokens missing or DB error: userId=%s error=%s",
      userId,
      error?.message ?? "no row"
    );
    return null;
  }

  const tokens = data as StoredFitbitTokens;
  const isExpired = new Date(tokens.expiry_date) <= new Date();

  if (!isExpired) {
    return tokens.access_token;
  }

  // Token expired — try to refresh (refresh failure is logged inside)
  return refreshFitbitAccessToken(userId, tokens.refresh_token, logger);
}

// --- Fitbit status ---

/**
 * Get Fitbit connection status for the user.
 * Includes integration config (target activity, last sync) if connected.
 */
export async function getFitbitStatus(userId: string): Promise<FitbitStatus> {
  const { data: tokenData, error: tokenError } = await supabaseAdmin
    .from("fitbit_tokens")
    .select("fitbit_user_id")
    .eq("user_id", userId)
    .single();

  if (tokenError || !tokenData) {
    return { connected: false };
  }

  // Also check for integration config
  const { data: integrationData } = await supabaseAdmin
    .from("fitbit_integrations")
    .select("target_activity_id, last_synced_at")
    .eq("user_id", userId)
    .single();

  const result: FitbitStatus = {
    connected: true,
    fitbitUserId: (tokenData as { fitbit_user_id: string }).fitbit_user_id,
  };

  if (integrationData) {
    const integration = integrationData as {
      target_activity_id: string;
      last_synced_at: string | null;
    };
    result.targetActivityId = integration.target_activity_id;
    if (integration.last_synced_at) {
      result.lastSyncedAt = integration.last_synced_at;
    }
  }

  return result;
}

// --- Disconnect ---

/**
 * Remove all Fitbit data for the user (tokens + integration config).
 * Existing touchpoints are preserved.
 */
export async function disconnectFitbit(userId: string): Promise<void> {
  // Delete integration config first (FK constraint)
  await supabaseAdmin
    .from("fitbit_integrations")
    .delete()
    .eq("user_id", userId);

  await supabaseAdmin
    .from("fitbit_tokens")
    .delete()
    .eq("user_id", userId);
}
