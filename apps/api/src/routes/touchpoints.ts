import type { FastifyInstance } from "fastify";
import { type TouchpointSource, validateTouchpointNote } from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapTouchpoint, type TouchpointRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError } from "../lib/errors.js";
import { recomputeActivityLastTouched } from "../lib/recompute-last-touched.js";

// ────────────────────────────────────────────
// Touchpoints (Create / List / Get / Patch / Delete)
// Only `note` and `timestamp` can be edited via PATCH.
// `source`, `activityId`, and `objectiveId` are immutable post-creation.
// DELETE recomputes the parent activity's last_touched_at.
// ────────────────────────────────────────────

export async function touchpointRoutes(app: FastifyInstance): Promise<void> {
  // ── List touchpoints ─────────────────────
  app.get<{
    Querystring: {
      activityId?: string;
      since?: string;
      limit?: string;
      offset?: string;
    };
  }>("/touchpoints", { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.user!.id;
    const limit = Math.min(
      Math.max(parseInt(request.query.limit ?? "20", 10) || 20, 1),
      500
    );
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
    if (request.query.since) {
      query = query.gte("timestamp", request.query.since);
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
  app.post<{
    Body: {
      activityId: string;
      timestamp: string;
      source: string;
      note?: string;
      externalId?: string;
      objectiveId?: string;
    };
  }>("/touchpoints", { preHandler: [requireAuth] }, async (request, reply) => {
      const userId = request.user!.id;
      const { activityId, timestamp, source, note, externalId, objectiveId } = request.body;

      if (!activityId || !timestamp || !source) {
        return reply.status(400).send(badRequest("activityId, timestamp, and source are required."));
      }

      const validSources: TouchpointSource[] = ["manual", "mva", "agent", "fitbit", "objective"];
      if (!validSources.includes(source as TouchpointSource)) {
        return reply.status(400).send(badRequest(`Invalid source: ${source}`));
      }

      const noteResult = validateTouchpointNote(note);
      if (!noteResult.ok) {
        return reply.status(400).send(badRequest(noteResult.error));
      }

      const insertData: Record<string, unknown> = {
        activity_id: activityId,
        user_id: userId,
        timestamp,
        source,
      };
      if (noteResult.value !== "") insertData.note = noteResult.value;
      if (externalId !== undefined) insertData.external_id = externalId;
      if (objectiveId !== undefined) insertData.objective_id = objectiveId;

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

  // ── Update touchpoint (note & timestamp only) ──
  app.patch<{
    Params: { touchpointId: string };
    Body: {
      timestamp?: string;
      note?: string;
      source?: unknown;
      activityId?: unknown;
      externalId?: unknown;
      objectiveId?: unknown;
    };
  }>(
    "/touchpoints/:touchpointId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { touchpointId } = request.params;
      const body = request.body ?? {};

      // Reject immutable field changes at the application layer
      if ("source" in body) {
        return reply
          .status(400)
          .send(badRequest("source is immutable and cannot be changed."));
      }
      if ("activityId" in body) {
        return reply
          .status(400)
          .send(badRequest("activityId is immutable and cannot be changed."));
      }
      if ("externalId" in body) {
        return reply
          .status(400)
          .send(badRequest("externalId is immutable and cannot be changed."));
      }
      if ("objectiveId" in body) {
        return reply
          .status(400)
          .send(badRequest("objectiveId is immutable and cannot be changed."));
      }

      // Build update payload — only note and timestamp
      const updateData: Record<string, unknown> = {};
      if (body.timestamp !== undefined) updateData.timestamp = body.timestamp;
      if (body.note !== undefined) {
        const noteResult = validateTouchpointNote(body.note);
        if (!noteResult.ok) {
          return reply.status(400).send(badRequest(noteResult.error));
        }
        updateData.note = noteResult.value;
      }

      if (Object.keys(updateData).length === 0) {
        return reply
          .status(400)
          .send(badRequest("At least one of timestamp or note must be provided."));
      }

      // Verify ownership first
      const { data: existing, error: fetchError } = await supabaseAdmin
        .from("touchpoints")
        .select("*")
        .eq("id", touchpointId)
        .eq("user_id", userId)
        .single();

      if (fetchError || !existing) {
        return reply.status(404).send(notFound("Touchpoint"));
      }

      // Perform the update
      const { data, error } = await supabaseAdmin
        .from("touchpoints")
        .update(updateData)
        .eq("id", touchpointId)
        .eq("user_id", userId)
        .select()
        .single();

      if (error) {
        return handleDbError(error, reply);
      }

      // Update the parent activity's last_touched_at if the (possibly new) timestamp is newer
      const finalTimestamp = (data as TouchpointRow).timestamp;
      const activityId = (data as TouchpointRow).activity_id;
      await supabaseAdmin
        .from("activities")
        .update({ last_touched_at: finalTimestamp })
        .eq("id", activityId)
        .eq("user_id", userId)
        .or(`last_touched_at.lt.${finalTimestamp},last_touched_at.is.null`);

      return { data: mapTouchpoint(data as TouchpointRow) };
    }
  );

  // ── Delete touchpoint ──
  app.delete<{ Params: { touchpointId: string } }>(
    "/touchpoints/:touchpointId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { touchpointId } = request.params;

      const { data: row, error: fetchError } = await supabaseAdmin
        .from("touchpoints")
        .select("id, activity_id, user_id")
        .eq("id", touchpointId)
        .eq("user_id", userId)
        .single();

      if (fetchError || !row) {
        return reply.status(404).send(notFound("Touchpoint"));
      }

      const { error: deleteError } = await supabaseAdmin
        .from("touchpoints")
        .delete()
        .eq("id", touchpointId)
        .eq("user_id", userId);

      if (deleteError) {
        return handleDbError(deleteError, reply);
      }

      await recomputeActivityLastTouched(row.activity_id, userId);

      return reply.status(204).send();
    }
  );
}
