/**
 * Fitbit routes — OAuth consent, callback, status, disconnect, integration, sync.
 *
 * All endpoints require authentication.
 * Fitbit features degrade gracefully when credentials are not configured.
 */

import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middleware/auth.js";
import { isFitbitConfigured } from "../config.js";
import {
  buildFitbitConsentUrl,
  exchangeFitbitCodeForTokens,
  getFitbitStatus,
  disconnectFitbit,
  resolveFitbitRedirectUri,
  verifyFitbitOAuthState,
  type FitbitOAuthPlatform,
} from "../lib/fitbit.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { syncFitbitWorkouts } from "../lib/fitbit-sync.js";
import { badRequest, errorBody, notFound } from "../lib/errors.js";

export async function fitbitRoutes(app: FastifyInstance): Promise<void> {
  function parsePlatform(input: unknown): FitbitOAuthPlatform {
    return input === "web" ? "web" : "native";
  }

  // ── GET /fitbit/consent-url ──────────────
  app.get<{ Querystring: { platform?: string } }>(
    "/fitbit/consent-url",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      if (!isFitbitConfigured()) {
        return reply.status(503).send(
          errorBody("SERVICE_UNAVAILABLE", "Fitbit integration is not configured.")
        );
      }

      const platform = parsePlatform(request.query?.platform);
      const url = buildFitbitConsentUrl(request.user!.id, platform);
      return { url };
    }
  );

  // ── POST /fitbit/callback ────────────────
  app.post<{ Body: { code?: string; state?: string; platform?: string } }>(
    "/fitbit/callback",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      if (!isFitbitConfigured()) {
        return reply.status(503).send(
          errorBody("SERVICE_UNAVAILABLE", "Fitbit integration is not configured.")
        );
      }

      const { code, state, platform: platformRaw } = request.body ?? {};
      if (!code) {
        return reply.status(400).send(badRequest("Authorization code is required."));
      }
      if (!state) {
        return reply.status(400).send(badRequest("OAuth state is required."));
      }
      const platform = parsePlatform(platformRaw);
      const redirectUri = resolveFitbitRedirectUri(platform);
      if (!verifyFitbitOAuthState(request.user!.id, state, redirectUri)) {
        return reply.status(400).send(badRequest("Invalid or expired OAuth state."));
      }

      try {
        await exchangeFitbitCodeForTokens(request.user!.id, code, redirectUri);
        const status = await getFitbitStatus(request.user!.id);
        return status;
      } catch (err) {
        request.log.error(err);
        return reply.status(400).send(
          badRequest("Failed to exchange authorization code. It may be expired or already used.")
        );
      }
    }
  );

  // ── GET /fitbit/status ───────────────────
  app.get(
    "/fitbit/status",
    { preHandler: [requireAuth] },
    async (request) => {
      const status = await getFitbitStatus(request.user!.id);
      return status;
    }
  );

  // ── POST /fitbit/disconnect ──────────────
  app.post(
    "/fitbit/disconnect",
    { preHandler: [requireAuth] },
    async (request) => {
      await disconnectFitbit(request.user!.id);
      return { connected: false };
    }
  );

  // ── GET /fitbit/integration ──────────────
  app.get(
    "/fitbit/integration",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;

      // Verify Fitbit is connected
      const { data: tokenData } = await supabaseAdmin
        .from("fitbit_tokens")
        .select("user_id")
        .eq("user_id", userId)
        .single();

      if (!tokenData) {
        return reply.status(404).send(notFound("Fitbit connection"));
      }

      const { data, error } = await supabaseAdmin
        .from("fitbit_integrations")
        .select("target_activity_id, last_synced_at")
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Fitbit integration"));
      }

      const row = data as { target_activity_id: string; last_synced_at: string | null };
      const result: Record<string, unknown> = {
        targetActivityId: row.target_activity_id,
      };
      if (row.last_synced_at) result.lastSyncedAt = row.last_synced_at;

      return result;
    }
  );

  // ── PUT /fitbit/integration ──────────────
  app.put<{ Body: { targetActivityId?: string } }>(
    "/fitbit/integration",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { targetActivityId } = request.body ?? {};

      if (!targetActivityId) {
        return reply.status(400).send(badRequest("targetActivityId is required."));
      }

      // Verify Fitbit is connected
      const { data: tokenData } = await supabaseAdmin
        .from("fitbit_tokens")
        .select("user_id")
        .eq("user_id", userId)
        .single();

      if (!tokenData) {
        return reply.status(404).send(notFound("Fitbit connection"));
      }

      // Verify the activity exists, belongs to the user, and is active
      const { data: activityData } = await supabaseAdmin
        .from("activities")
        .select("id, state")
        .eq("id", targetActivityId)
        .eq("user_id", userId)
        .single();

      if (!activityData) {
        return reply.status(400).send(badRequest("Activity not found or does not belong to you."));
      }

      const activity = activityData as { id: string; state: string };
      if (activity.state !== "active") {
        return reply.status(400).send(badRequest("Target activity must be in 'active' state."));
      }

      // Upsert integration config
      const { error } = await supabaseAdmin
        .from("fitbit_integrations")
        .upsert(
          {
            user_id: userId,
            target_activity_id: targetActivityId,
          },
          { onConflict: "user_id" }
        );

      if (error) {
        request.log.error(error);
        return reply.status(500).send(errorBody("INTERNAL_ERROR", "Failed to update integration."));
      }

      // Re-fetch to return fresh data
      const { data: freshData } = await supabaseAdmin
        .from("fitbit_integrations")
        .select("target_activity_id, last_synced_at")
        .eq("user_id", userId)
        .single();

      const row = freshData as { target_activity_id: string; last_synced_at: string | null };
      const result: Record<string, unknown> = {
        targetActivityId: row.target_activity_id,
      };
      if (row.last_synced_at) result.lastSyncedAt = row.last_synced_at;

      return result;
    }
  );

  // ── POST /fitbit/sync ──────────────────
  app.post(
    "/fitbit/sync",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;

      // Verify Fitbit is connected
      const { data: tokenData } = await supabaseAdmin
        .from("fitbit_tokens")
        .select("user_id")
        .eq("user_id", userId)
        .single();

      if (!tokenData) {
        return reply.status(404).send(notFound("Fitbit connection"));
      }

      // Verify integration is configured
      const { data: integrationData } = await supabaseAdmin
        .from("fitbit_integrations")
        .select("target_activity_id, last_synced_at")
        .eq("user_id", userId)
        .single();

      if (!integrationData) {
        return reply.status(400).send(badRequest("No integration configured. Set a target activity first."));
      }

      const integration = integrationData as {
        target_activity_id: string;
        last_synced_at: string | null;
      };

      try {
        const result = await syncFitbitWorkouts(
          userId,
          integration.target_activity_id,
          integration.last_synced_at,
          request.log
        );
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        if (message === "FITBIT_AUTH_FAILED") {
          return reply.status(502).send(
            errorBody("FITBIT_AUTH_FAILED", "Could not authenticate with Fitbit. Try reconnecting.")
          );
        }
        request.log.error(err);
        return reply.status(502).send(
          errorBody("FITBIT_API_ERROR", "Could not reach Fitbit. Try again in a moment.")
        );
      }
    }
  );
}
