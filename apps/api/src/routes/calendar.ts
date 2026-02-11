/**
 * Calendar routes — Google Calendar OAuth consent, callback, status, events.
 *
 * All endpoints require authentication.
 * Calendar features degrade gracefully when Google credentials are not configured.
 */

import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middleware/auth.js";
import { isGoogleCalendarConfigured } from "../config.js";
import {
  buildConsentUrl,
  exchangeCodeForTokens,
  getCalendarStatus,
  disconnectCalendar,
  getUpcomingEvents,
} from "../lib/google-calendar.js";
import { badRequest, errorBody } from "../lib/errors.js";

export async function calendarRoutes(app: FastifyInstance): Promise<void> {
  // ── GET /calendar/consent-url ──────────────
  app.get(
    "/calendar/consent-url",
    { preHandler: [requireAuth] },
    async (_request, reply) => {
      if (!isGoogleCalendarConfigured()) {
        return reply.status(503).send(
          errorBody("SERVICE_UNAVAILABLE", "Google Calendar integration is not configured.")
        );
      }

      const url = buildConsentUrl();
      return { url };
    }
  );

  // ── POST /calendar/callback ────────────────
  app.post<{ Body: { code?: string } }>(
    "/calendar/callback",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      if (!isGoogleCalendarConfigured()) {
        return reply.status(503).send(
          errorBody("SERVICE_UNAVAILABLE", "Google Calendar integration is not configured.")
        );
      }

      const { code } = request.body ?? {};
      if (!code) {
        return reply.status(400).send(badRequest("Authorization code is required."));
      }

      try {
        await exchangeCodeForTokens(request.user!.id, code);
        const status = await getCalendarStatus(request.user!.id);
        return status;
      } catch (err) {
        request.log.error(err);
        return reply.status(400).send(
          badRequest("Failed to exchange authorization code. It may be expired or already used.")
        );
      }
    }
  );

  // ── GET /calendar/status ───────────────────
  app.get(
    "/calendar/status",
    { preHandler: [requireAuth] },
    async (request) => {
      const status = await getCalendarStatus(request.user!.id);
      return status;
    }
  );

  // ── POST /calendar/disconnect ──────────────
  app.post(
    "/calendar/disconnect",
    { preHandler: [requireAuth] },
    async (request) => {
      await disconnectCalendar(request.user!.id);
      return { connected: false };
    }
  );

  // ── GET /calendar/events ───────────────────
  app.get(
    "/calendar/events",
    { preHandler: [requireAuth] },
    async (request) => {
      const { events, connected } = await getUpcomingEvents(
        request.user!.id,
        7,
        request.log
      );
      return { data: events, connected };
    }
  );
}
