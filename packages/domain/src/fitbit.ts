/**
 * Fitbit domain helpers — pure functions for Fitbit data formatting.
 */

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
