/**
 * Fitbit domain helpers — pure functions for Fitbit data formatting.
 */

/** Fitbit activity type ID for Run. Some devices (e.g. Pixel Watch 3) log runs as "Structured Workout". */
export const FITBIT_ACTIVITY_TYPE_RUN = 90013;

/**
 * Returns the display name for a Fitbit activity. When the API returns
 * "Structured Workout" but activityTypeId is Run, we show "Run".
 */
export function getFitbitDisplayActivityName(
  activityName: string,
  activityTypeId: number | undefined
): string {
  if (
    activityTypeId === FITBIT_ACTIVITY_TYPE_RUN &&
    /structured\s*workout/i.test(activityName)
  ) {
    return "Run";
  }
  return activityName;
}

/**
 * Formats a Fitbit workout into a human-readable touchpoint note.
 *
 * @param durationMinutes - Workout duration in minutes
 * @param activityType - Fitbit activity type name (e.g., "Run", "Bike Ride", "Yoga")
 * @returns Formatted string like "35 min Run", "1h 15 min Bike Ride", "20 min Yoga"
 */
export function formatFitbitWorkoutNote(
  durationMinutes: number,
  activityType: string
): string {
  const durationStr = formatDuration(durationMinutes);
  return `${durationStr} ${activityType}`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${remainingMinutes} min`;
}
