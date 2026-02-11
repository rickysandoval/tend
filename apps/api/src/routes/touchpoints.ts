import type { FastifyInstance } from "fastify";
import type { TouchpointSource } from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapTouchpoint, type TouchpointRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError } from "../lib/errors.js";

// ────────────────────────────────────────────
// Touchpoints (Create / List / Get)
// Note: Touchpoints are append-only by design.
// DELETE is spec'd in OpenAPI but DB triggers prevent it;
// the route handler returns a clear 400 error.
// ────────────────────────────────────────────

export async function touchpointRoutes(app: FastifyInstance): Promise<void> {
  // ── List touchpoints ─────────────────────
  app.get<{ Querystring: { activityId?: string; limit?: string; offset?: string } }>(
    "/touchpoints",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const limit = Math.min(Math.max(parseInt(request.query.limit ?? "20", 10) || 20, 1), 100);
      const offset = Math.max(parseInt(request.query.offset ?? "0", 10) || 0, 0);

      let query = supabaseAdmin
        .from("touchpoints")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("timestamp", { ascending: false })
        .range(offset, offset + limit - 1);

      if (request.query.activityId) {
        query = query.eq("activity_id", request.query.activityId);
      }

      const { data, count, error } = await query;

      if (error) {
        return handleDbError(error, reply);
      }

      return {
        data: (data as TouchpointRow[]).map(mapTouchpoint),
        meta: { limit, offset, total: count ?? 0 },
      };
    }
  );

  // ── Create touchpoint ────────────────────
  app.post<{ Body: { activityId: string; timestamp: string; source: string; note?: string } }>(
    "/touchpoints",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { activityId, timestamp, source, note } = request.body;

      if (!activityId || !timestamp || !source) {
        return reply.status(400).send(badRequest("activityId, timestamp, and source are required."));
      }

      const validSources: TouchpointSource[] = ["manual", "mva", "agent"];
      if (!validSources.includes(source as TouchpointSource)) {
        return reply.status(400).send(badRequest(`Invalid source: ${source}`));
      }

      const insertData: Record<string, unknown> = {
        activity_id: activityId,
        user_id: userId,
        timestamp,
        source,
      };
      if (note !== undefined) insertData.note = note;

      const { data, error } = await supabaseAdmin
        .from("touchpoints")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        return handleDbError(error, reply);
      }

      // Update the parent activity's last_touched_at if this timestamp is newer
      await supabaseAdmin
        .from("activities")
        .update({ last_touched_at: timestamp })
        .eq("id", activityId)
        .eq("user_id", userId)
        .or(`last_touched_at.lt.${timestamp},last_touched_at.is.null`);

      return reply.status(201).send({ data: mapTouchpoint(data as TouchpointRow) });
    }
  );

  // ── Get touchpoint by ID ─────────────────
  app.get<{ Params: { touchpointId: string } }>(
    "/touchpoints/:touchpointId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { touchpointId } = request.params;

      const { data, error } = await supabaseAdmin
        .from("touchpoints")
        .select("*")
        .eq("id", touchpointId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Touchpoint"));
      }

      return { data: mapTouchpoint(data as TouchpointRow) };
    }
  );

  // ── Delete touchpoint (append-only guard) ──
  app.delete<{ Params: { touchpointId: string } }>(
    "/touchpoints/:touchpointId",
    { preHandler: [requireAuth] },
    async (_request, reply) => {
      // Touchpoints are append-only by design.
      // The DB trigger also prevents this, but we reject at the application layer first.
      return reply
        .status(400)
        .send(badRequest("Touchpoints are append-only and cannot be deleted."));
    }
  );
}
