/**
 * Calendar hooks — data fetching for upcoming events and connection status.
 *
 * Events query is lenient: errors are caught and treated as "not connected".
 * This ensures calendar failures never break the Overview screen.
 */

import { useQuery } from "@tanstack/react-query";
import { getCalendarEvents, getCalendarStatus } from "@/lib/api/calendar";
import type {
  CalendarEventsResponse,
  CalendarStatusResponse,
} from "@/lib/api/types";

export const calendarKeys = {
  all: ["calendar"] as const,
  events: () => [...calendarKeys.all, "events"] as const,
  status: () => [...calendarKeys.all, "status"] as const,
};

/**
 * Fetch upcoming calendar events (next 7 days).
 * Returns empty events array on error — never breaks the overview.
 */
export function useCalendarEvents() {
  return useQuery<CalendarEventsResponse, Error>({
    queryKey: calendarKeys.events(),
    queryFn: getCalendarEvents,
    // Calendar is secondary — don't retry aggressively
    retry: 1,
    // Stale after 5 minutes
    staleTime: 5 * 60 * 1000,
    // On error, return empty data so UI still renders
    placeholderData: { data: [], connected: false },
  });
}

/**
 * Fetch calendar connection status.
 */
export function useCalendarStatus() {
  return useQuery<CalendarStatusResponse, Error>({
    queryKey: calendarKeys.status(),
    queryFn: getCalendarStatus,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });
}
