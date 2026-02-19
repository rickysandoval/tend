/**
 * Fitbit workout sync service — fetches recent workouts and creates touchpoints.
 *
 * Uses the Fitbit Activity Logs API to fetch recent workouts, deduplicates by
 * external_id, and creates touchpoints for new workouts.
 *
 * Sync window:
 *  - First sync: last 7 days
 *  - Subsequent syncs: last_synced_at - 1 day (overlap buffer)
 *
 * Rate limits: Fitbit allows 150 requests/user/hour. Each sync uses 1-2 requests.
 */

import {
  formatFitbitWorkoutNote,
  getFitbitDisplayActivityName,
} from "@tldr/domain";
import { supabaseAdmin } from "./supabase.js";
import { getValidFitbitAccessToken } from "./fitbit.js";

const FITBIT_API_BASE = "https://api.fitbit.com";

// --- Types ---

/** Raw activity item from Fitbit Activity Log List API (camelCase as in response). */
interface FitbitActivityLogRaw {
  logId: number;
  activityName: string;
  activityTypeId?: number;
  startTime: string; // "HH:mm" or full ISO
  originalStartTime?: string;
  duration: number;
  startDate?: string; // sometimes omitted when startTime is ISO
  activeDuration: number;
}

interface FitbitActivityLog {
  logId: number;
  activityName: string;
  activityTypeId: number | undefined;
  startTime: string;
  startDate: string | undefined;
  duration: number;
  activeDuration: number;
}

interface FitbitActivityListResponse {
  activities: FitbitActivityLogRaw[];
}

export interface SyncResult {
  synced: number;
  alreadyImported: number;
  lastSyncedAt: string;
}

// --- Sync implementation ---

/**
 * Sync recent Fitbit workouts for a user.
 *
 * @returns Sync result with counts of new/skipped workouts.
 * @throws Error if Fitbit API is unreachable or returns errors.
 */
export async function syncFitbitWorkouts(
  userId: string,
  targetActivityId: string,
  lastSyncedAt: string | null,
  logger?: { error: (msg: string, ...args: unknown[]) => void }
): Promise<SyncResult> {
  // 1. Get a valid access token (refreshes if expired)
  const accessToken = await getValidFitbitAccessToken(userId, logger);
  if (!accessToken) {
    throw new Error("FITBIT_AUTH_FAILED");
  }

  // 2. Determine sync window
  let afterDate: string;
  if (lastSyncedAt) {
    // Overlap buffer: start 1 day before last sync
    const d = new Date(lastSyncedAt);
    d.setDate(d.getDate() - 1);
    afterDate = formatDate(d);
  } else {
    // First sync: last 7 days
    const d = new Date();
    d.setDate(d.getDate() - 7);
    afterDate = formatDate(d);
  }

  // 3. Fetch workouts from Fitbit
  let activities: FitbitActivityLog[];
  try {
    activities = await fetchFitbitWorkouts(accessToken, afterDate);
  } catch (err) {
    logger?.error("Fitbit API fetch error:", err);
    throw new Error("FITBIT_API_ERROR");
  }

  if (activities.length === 0) {
    // Update last_synced_at even with no new workouts
    const now = new Date().toISOString();
    await updateLastSyncedAt(userId, now);
    return { synced: 0, alreadyImported: 0, lastSyncedAt: now };
  }

  // 4. Check which workouts are already imported (dedup by Fitbit logId).
  // Reconnecting Fitbit and syncing again does not create duplicate touchpoints.
  const externalIds = activities.map((a) => String(a.logId));
  const { data: existingRows } = await supabaseAdmin
    .from("touchpoints")
    .select("external_id")
    .eq("activity_id", targetActivityId)
    .in("external_id", externalIds);

  const existingSet = new Set(
    (existingRows ?? []).map(
      (r: { external_id: string | null }) => r.external_id
    )
  );

  // 5. Create touchpoints for new workouts
  const newWorkouts = activities.filter(
    (a) => !existingSet.has(String(a.logId))
  );

  let synced = 0;
  for (const workout of newWorkouts) {
    const durationMinutes = Math.round(workout.activeDuration / 60000);
    const displayName = getFitbitDisplayActivityName(
      workout.activityName,
      workout.activityTypeId
    );
    const note = formatFitbitWorkoutNote(durationMinutes, displayName);
    const timestamp = parseFitbitTimestamp(workout.startDate, workout.startTime);
    if (!timestamp) {
      logger?.error(
        `Skipping Fitbit workout with invalid timestamp format (logId=${workout.logId}, startDate=${workout.startDate}, startTime=${workout.startTime})`
      );
      continue;
    }

    const { error } = await supabaseAdmin.from("touchpoints").insert({
      activity_id: targetActivityId,
      user_id: userId,
      timestamp,
      note,
      source: "fitbit",
      external_id: String(workout.logId),
    });

    if (error) {
      // If it's a duplicate constraint error, skip it (race condition safety)
      if (error.code === "23505") continue;
      logger?.error("Failed to insert Fitbit touchpoint:", error);
      continue;
    }
    synced++;
  }

  // 6. Update last_touched_at on the target activity if new touchpoints were created
  if (synced > 0) {
    // Find the latest timestamp among newly created touchpoints
    const latestTimestamp = newWorkouts
      .map((w) => parseFitbitTimestamp(w.startDate, w.startTime))
      .filter((ts): ts is string => ts !== null)
      .sort()
      .pop();

    if (latestTimestamp) {
      await supabaseAdmin
        .from("activities")
        .update({ last_touched_at: latestTimestamp })
        .eq("id", targetActivityId)
        .eq("user_id", userId)
        .or(
          `last_touched_at.lt.${latestTimestamp},last_touched_at.is.null`
        );
    }
  }

  // 7. Update last_synced_at
  const now = new Date().toISOString();
  await updateLastSyncedAt(userId, now);

  return {
    synced,
    alreadyImported: activities.length - newWorkouts.length,
    lastSyncedAt: now,
  };
}

// --- Internal helpers ---

/** Normalize raw API activities: ensure startDate when startTime is ISO, pass through activityTypeId. */
function normalizeActivities(
  raw: FitbitActivityLogRaw[]
): FitbitActivityLog[] {
  return raw.map((a) => {
    let startDate: string | undefined = a.startDate;
    if (!startDate && a.startTime && a.startTime.includes("T")) {
      const d = new Date(a.startTime);
      if (!Number.isNaN(d.getTime())) {
        startDate = formatDate(d);
      }
    }
    return {
      logId: a.logId,
      activityName: a.activityName,
      activityTypeId: a.activityTypeId,
      startTime: a.startTime,
      startDate,
      duration: a.duration,
      activeDuration: a.activeDuration,
    };
  });
}

async function fetchFitbitWorkouts(
  accessToken: string,
  afterDate: string
): Promise<FitbitActivityLog[]> {
  const params = new URLSearchParams({
    afterDate,
    sort: "asc",
    limit: "100",
    offset: "0",
  });

  const response = await fetch(
    `${FITBIT_API_BASE}/1/user/-/activities/list.json?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Fitbit API ${response.status}: ${text}`);
  }

  const data = (await response.json()) as FitbitActivityListResponse;
  const raw = data.activities ?? [];
  return normalizeActivities(raw);
}

async function updateLastSyncedAt(
  userId: string,
  timestamp: string
): Promise<void> {
  await supabaseAdmin
    .from("fitbit_integrations")
    .update({ last_synced_at: timestamp })
    .eq("user_id", userId);
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function parseFitbitTimestamp(
  startDate: string | undefined,
  startTime: string | undefined
): string | null {
  if (!startTime) return null;
  const raw = startTime.trim();
  if (!raw) return null;

  // Some Fitbit payloads may include a full timestamp in startTime.
  // In that case startDate may be omitted; parse directly.
  if (raw.includes("T")) {
    const parsedDirect = new Date(raw);
    if (!Number.isNaN(parsedDirect.getTime())) {
      return parsedDirect.toISOString();
    }
  }

  if (!startDate) return null;

  // Accept common formats:
  //  - HH:mm
  //  - HH:mm:ss
  //  - HH:mm:ss.SSS
  //  - h:mm AM/PM
  //  - Any of the above with Z or ±HH:MM
  const match = raw.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:\s*([AaPp][Mm]))?(?:([Zz]|[+-]\d{2}:\d{2}))?$/
  );
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? "0");
  const msRaw = match[4];
  const ampm = match[5]?.toUpperCase();
  const timezone = match[6] ?? "";

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    Number.isNaN(second) ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  if (ampm) {
    if (hour < 1 || hour > 12) return null;
    if (ampm === "AM") {
      if (hour === 12) hour = 0;
    } else if (hour < 12) {
      hour += 12;
    }
  } else if (hour < 0 || hour > 23) {
    return null;
  }

  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const ss = String(second).padStart(2, "0");
  const ms = msRaw ? `.${msRaw.padEnd(3, "0").slice(0, 3)}` : "";
  const isoCandidate = `${startDate}T${hh}:${mm}:${ss}${ms}${timezone}`;
  const parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString();
}
