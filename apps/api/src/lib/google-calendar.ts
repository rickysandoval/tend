/**
 * Google Calendar service — OAuth2 consent/token handling and event fetching.
 *
 * Uses raw fetch to Google's REST APIs to keep dependencies light.
 * All operations are user-scoped via stored per-user tokens.
 *
 * Endpoints used:
 *  - OAuth2 consent: https://accounts.google.com/o/oauth2/v2/auth
 *  - Token exchange: https://oauth2.googleapis.com/token
 *  - Calendar events: https://www.googleapis.com/calendar/v3/calendars/primary/events
 */

import { config } from "../config.js";
import { supabaseAdmin } from "./supabase.js";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_CALENDAR_API = "https://www.googleapis.com/calendar/v3";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";

// --- Types ---

export interface CalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  allDay: boolean;
}

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
}

interface GoogleCalendarEventItem {
  id?: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  status?: string;
}

interface StoredTokens {
  access_token: string;
  refresh_token: string;
  token_expiry: string;
}

// --- Consent URL ---

/**
 * Build the Google OAuth2 consent URL for calendar.readonly scope.
 * Uses `access_type=offline` to get a refresh token.
 */
export function buildConsentUrl(state?: string): string {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: CALENDAR_SCOPE,
    access_type: "offline",
    prompt: "consent",
  });
  if (state) {
    params.set("state", state);
  }
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

// --- Token exchange ---

/**
 * Exchange an authorization code for access/refresh tokens.
 * Stores the tokens in the database for the given user.
 */
export async function exchangeCodeForTokens(
  userId: string,
  code: string
): Promise<void> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: config.google.redirectUri,
      grant_type: "authorization_code",
      code,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google token exchange failed: ${errorText}`);
  }

  const data = (await response.json()) as GoogleTokenResponse;

  const expiry = new Date(Date.now() + data.expires_in * 1000).toISOString();

  // Upsert tokens (one row per user)
  const { error } = await supabaseAdmin
    .from("google_calendar_tokens")
    .upsert(
      {
        user_id: userId,
        access_token: data.access_token,
        refresh_token: data.refresh_token ?? "",
        token_expiry: expiry,
        scopes: data.scope,
      },
      { onConflict: "user_id" }
    );

  if (error) {
    throw new Error(`Failed to store calendar tokens: ${error.message}`);
  }
}

// --- Token refresh ---

/**
 * Refresh an expired access token using the stored refresh token.
 * Updates the stored tokens in the database.
 * Returns the new access token, or null if refresh fails.
 */
async function refreshAccessToken(
  userId: string,
  refreshToken: string
): Promise<string | null> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as GoogleTokenResponse;
  const expiry = new Date(Date.now() + data.expires_in * 1000).toISOString();

  await supabaseAdmin
    .from("google_calendar_tokens")
    .update({
      access_token: data.access_token,
      token_expiry: expiry,
    })
    .eq("user_id", userId);

  return data.access_token;
}

// --- Token retrieval ---

/**
 * Get a valid access token for the user.
 * Automatically refreshes if expired.
 * Returns null if no tokens are stored or refresh fails.
 */
async function getValidAccessToken(userId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("google_calendar_tokens")
    .select("access_token, refresh_token, token_expiry")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return null;
  }

  const tokens = data as StoredTokens;
  const isExpired = new Date(tokens.token_expiry) <= new Date();

  if (!isExpired) {
    return tokens.access_token;
  }

  // Token expired — try to refresh
  return refreshAccessToken(userId, tokens.refresh_token);
}

// --- Calendar status ---

/**
 * Check if the user has connected their Google Calendar.
 * Returns connection status and connected-at timestamp.
 */
export async function getCalendarStatus(
  userId: string
): Promise<{ connected: boolean; connectedAt?: string }> {
  const { data, error } = await supabaseAdmin
    .from("google_calendar_tokens")
    .select("created_at")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return { connected: false };
  }

  return {
    connected: true,
    connectedAt: (data as { created_at: string }).created_at,
  };
}

// --- Disconnect ---

/**
 * Remove stored Google Calendar tokens for the user.
 */
export async function disconnectCalendar(userId: string): Promise<void> {
  await supabaseAdmin
    .from("google_calendar_tokens")
    .delete()
    .eq("user_id", userId);
}

// --- Event fetching ---

/**
 * Fetch upcoming calendar events for the next `days` days.
 * Returns an empty array if calendar is not connected or fetch fails.
 *
 * Graceful degradation: errors are caught and logged, never thrown.
 */
export async function getUpcomingEvents(
  userId: string,
  days = 7,
  logger?: { error: (msg: string, ...args: unknown[]) => void }
): Promise<{ events: CalendarEvent[]; connected: boolean }> {
  const accessToken = await getValidAccessToken(userId);

  if (!accessToken) {
    return { events: [], connected: false };
  }

  try {
    const now = new Date();
    const future = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const params = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: future.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "50",
    });

    const response = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/primary/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!response.ok) {
      logger?.error("Google Calendar API error:", response.status, await response.text());
      return { events: [], connected: true };
    }

    const data = (await response.json()) as { items?: GoogleCalendarEventItem[] };
    const events: CalendarEvent[] = (data.items ?? [])
      .filter((item) => item.status !== "cancelled")
      .map((item) => ({
        id: item.id ?? "",
        summary: item.summary ?? "(No title)",
        start: item.start?.dateTime ?? item.start?.date ?? "",
        end: item.end?.dateTime ?? item.end?.date ?? "",
        allDay: !item.start?.dateTime,
      }));

    return { events, connected: true };
  } catch (err) {
    logger?.error("Google Calendar fetch error:", err);
    return { events: [], connected: true };
  }
}
