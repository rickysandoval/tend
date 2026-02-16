/**
 * Feedback route — write-only endpoint for beta tester feedback.
 * POST /feedback creates a row in the feedback table. No read/list/delete.
 */

import type { FastifyInstance } from "fastify";
import {
  validateFeedbackMessage,
  validateFeedbackScreenContext,
  validateFeedbackAppVersion,
  validateFeedbackPlatform,
} from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { badRequest, errorBody } from "../lib/errors.js";

interface CreateFeedbackBody {
  message?: string;
  screenContext?: string;
  appVersion?: string;
  platform?: string;
}

export async function feedbackRoutes(app: FastifyInstance): Promise<void> {
  // ── POST /feedback ────────────────────────
  app.post<{ Body: CreateFeedbackBody }>(
    "/feedback",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { message, screenContext, appVersion, platform } =
        request.body ?? {};

      const messageResult = validateFeedbackMessage(message ?? "");
      if (!messageResult.ok) {
        return reply.status(400).send(badRequest(messageResult.error));
      }
      const screenContextResult = validateFeedbackScreenContext(screenContext);
      if (!screenContextResult.ok) {
        return reply.status(400).send(badRequest(screenContextResult.error));
      }
      const appVersionResult = validateFeedbackAppVersion(appVersion);
      if (!appVersionResult.ok) {
        return reply.status(400).send(badRequest(appVersionResult.error));
      }
      const platformResult = validateFeedbackPlatform(platform);
      if (!platformResult.ok) {
        return reply.status(400).send(badRequest(platformResult.error));
      }

      const userId = request.user!.id;

      const { data, error } = await supabaseAdmin
        .from("feedback")
        .insert({
          user_id: userId,
          message: messageResult.value,
          screen_context: screenContextResult.value || null,
          app_version: appVersionResult.value || null,
          platform: platformResult.value || null,
        })
        .select("id, created_at")
        .single();

      if (error) {
        request.log.error(error);
        return reply
          .status(500)
          .send(errorBody("INTERNAL_ERROR", "Failed to submit feedback."));
      }

      return reply.status(201).send({
        id: data.id,
        createdAt: data.created_at,
      });
    }
  );
}
