import { supabaseAdmin } from "./supabase.js";

/**
 * Recomputes activity.last_touched_at from remaining touchpoints for the activity.
 * Call after deleting a touchpoint (or when removing the objective-completion touchpoint).
 */
export async function recomputeActivityLastTouched(
  activityId: string,
  userId: string
): Promise<void> {
  const { data } = await supabaseAdmin
    .from("touchpoints")
    .select("timestamp")
    .eq("activity_id", activityId)
    .eq("user_id", userId)
    .order("timestamp", { ascending: false })
    .limit(1)
    .maybeSingle();

  const lastTouchedAt = data?.timestamp ?? null;

  await supabaseAdmin
    .from("activities")
    .update({ last_touched_at: lastTouchedAt })
    .eq("id", activityId)
    .eq("user_id", userId);
}
