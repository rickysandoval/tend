import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

/**
 * Supabase admin client using service role key.
 * Bypasses RLS — user-scoping is enforced in route handlers via userId filtering.
 */
export const supabaseAdmin = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
