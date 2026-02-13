/**
 * Feedback route — write-only endpoint for beta tester feedback.
 * POST /feedback creates a row in the feedback table. No read/list/delete.
 */

import type { FastifyInstance } from "fastify";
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

      // Validate message is present and non-empty after trimming
      if (!message || message.trim().length === 0) {
        return reply
          .status(400)
          .send(badRequest("Message is required and cannot be empty."));
      }

      const userId = request.user!.id;

      const { data, error } = await supabaseAdmin
        .from("feedback")
        .insert({
          user_id: userId,
          message: message.trim(),
          screen_context: screenContext ?? null,
          app_version: appVersion ?? null,
          platform: platform ?? null,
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
