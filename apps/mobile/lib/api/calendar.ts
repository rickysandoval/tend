/**
 * Calendar API functions — maps to the /calendar/* endpoints.
 */

import { apiFetch } from "../api-client";
import type {
  CalendarEventsResponse,
  CalendarStatusResponse,
  CalendarConsentUrlResponse,
} from "./types";

/** GET /calendar/events — upcoming events (next 7 days) */
export function getCalendarEvents(): Promise<CalendarEventsResponse> {
  return apiFetch<CalendarEventsResponse>("/calendar/events");
}

/** GET /calendar/status — connection status */
export function getCalendarStatus(): Promise<CalendarStatusResponse> {
  return apiFetch<CalendarStatusResponse>("/calendar/status");
}

/** GET /calendar/consent-url — OAuth consent URL */
export function getCalendarConsentUrl(): Promise<CalendarConsentUrlResponse> {
  return apiFetch<CalendarConsentUrlResponse>("/calendar/consent-url");
}

/** POST /calendar/callback — exchange auth code for tokens */
export function submitCalendarCallback(
  code: string
): Promise<CalendarStatusResponse> {
  return apiFetch<CalendarStatusResponse>("/calendar/callback", {
    method: "POST",
    body: { code },
  });
}

/** POST /calendar/disconnect — remove calendar connection */
export function disconnectCalendar(): Promise<CalendarStatusResponse> {
  return apiFetch<CalendarStatusResponse>("/calendar/disconnect", {
    method: "POST",
  });
}
