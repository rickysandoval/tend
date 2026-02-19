import { supabaseAdmin } from "./supabase.js";

/**
 * Recomputes thread.last_touched_at from remaining touchpoints for the thread.
 * Call after deleting a touchpoint (or when removing the objective-completion touchpoint).
 */
export async function recomputeThreadLastTouched(
  threadId: string,
  userId: string
): Promise<void> {
  const { data } = await supabaseAdmin
    .from("touchpoints")
    .select("timestamp")
    .eq("thread_id", threadId)
    .eq("user_id", userId)
    .order("timestamp", { ascending: false })
    .limit(1)
    .maybeSingle();

  const lastTouchedAt = data?.timestamp ?? null;

  await supabaseAdmin
    .from("threads")
    .update({ last_touched_at: lastTouchedAt })
    .eq("id", threadId)
    .eq("user_id", userId);
}
