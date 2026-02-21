import type { FastifyInstance } from "fastify";
import {
  assertValidObjectiveTransition,
  DomainTransitionError,
  type ObjectiveStatus,
  validateObjectiveLabel,
  validateObjectiveTarget,
} from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapObjective, type ObjectiveRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError, errorBody } from "../lib/errors.js";
import { recomputeThreadLastTouched } from "../lib/recompute-last-touched.js";

// ────────────────────────────────────────────
// Objectives CRUD
// ────────────────────────────────────────────

export async function objectiveRoutes(app: FastifyInstance): Promise<void> {
  // ── List objectives ──────────────────────
  app.get<{
    Querystring: {
      threadId?: string;
      limit?: string;
      offset?: string;
      status?: "open" | "completed" | "archived";
    };
  }>("/objectives", { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.user!.id;
    const limit = Math.min(Math.max(parseInt(request.query.limit ?? "20", 10) || 20, 1), 100);
    const offset = Math.max(parseInt(request.query.offset ?? "0", 10) || 0, 0);

    let query = supabaseAdmin
      .from("objectives")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (request.query.threadId) {
      query = query.eq("thread_id", request.query.threadId);
    }
    if (request.query.status) {
      query = query.eq("status", request.query.status);
    }

    const { data, count, error } = await query;

    if (error) {
      return handleDbError(error, reply);
    }

    return {
      data: (data as ObjectiveRow[]).map(mapObjective),
      meta: { limit, offset, total: count ?? 0 },
    };
  });

  // ── Create objective ─────────────────────
  app.post<{
    Body: {
      threadId: string;
      label: string;
      status?: string;
      target?: string;
      sortOrder?: number;
    };
  }>("/objectives", { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.user!.id;
    const { threadId, label, status, target, sortOrder } = request.body;

    if (!threadId) {
      return reply.status(400).send(badRequest("threadId is required."));
    }
    const labelResult = validateObjectiveLabel(label ?? "");
    if (!labelResult.ok) {
      return reply.status(400).send(badRequest(labelResult.error));
    }
    const targetResult = validateObjectiveTarget(target);
    if (!targetResult.ok) {
      return reply.status(400).send(badRequest(targetResult.error));
    }

    const validStatuses: ObjectiveStatus[] = ["open", "completed", "archived"];
    const effectiveStatus = status ?? "open";
    if (!validStatuses.includes(effectiveStatus as ObjectiveStatus)) {
      return reply.status(400).send(badRequest(`Invalid status: ${effectiveStatus}`));
    }

    const insertData: Record<string, unknown> = {
      thread_id: threadId,
      user_id: userId,
      label: labelResult.value,
      status: effectiveStatus,
    };
    if (targetResult.value !== "") insertData.target = targetResult.value;
    if (sortOrder !== undefined && sortOrder !== null) insertData.sort_order = sortOrder;

    // Set timestamp fields for non-open initial status
    if (effectiveStatus === "completed") {
      insertData.completed_at = new Date().toISOString();
    } else if (effectiveStatus === "archived") {
      insertData.archived_at = new Date().toISOString();
    }

    const { data, error } = await supabaseAdmin
      .from("objectives")
      .insert(insertData)
      .select()
      .single();

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(201).send({ data: mapObjective(data as ObjectiveRow) });
    }
  );

  // ── Get objective by ID ──────────────────
  app.get<{ Params: { objectiveId: string } }>(
    "/objectives/:objectiveId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { objectiveId } = request.params;

      const { data, error } = await supabaseAdmin
        .from("objectives")
        .select("*")
        .eq("id", objectiveId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Objective"));
      }

      return { data: mapObjective(data as ObjectiveRow) };
    }
  );

  // ── Update objective ─────────────────────
  app.patch<{
    Params: { objectiveId: string };
    Body: { label?: string; status?: string; target?: string; sortOrder?: number };
  }>(
    "/objectives/:objectiveId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { objectiveId } = request.params;
      const { label, status, target, sortOrder } = request.body;

      if (
        label === undefined &&
        status === undefined &&
        target === undefined &&
        sortOrder === undefined
      ) {
        return reply.status(400).send(badRequest("No fields to update."));
      }

      let fromStatus: ObjectiveStatus | null = null;
      const updateData: Record<string, unknown> = {};
      if (target !== undefined) {
        const targetResult = validateObjectiveTarget(target);
        if (!targetResult.ok) {
          return reply.status(400).send(badRequest(targetResult.error));
        }
        updateData.target = targetResult.value === "" ? null : targetResult.value;
      }
      if (sortOrder !== undefined) {
        updateData.sort_order = sortOrder;
      }
      if (label !== undefined) {
        const labelResult = validateObjectiveLabel(label);
        if (!labelResult.ok) {
          return reply.status(400).send(badRequest(labelResult.error));
        }
        updateData.label = labelResult.value;
      }

      // If status is changing, validate the transition
      if (status !== undefined) {
        const { data: current, error: fetchError } = await supabaseAdmin
          .from("objectives")
          .select("*")
          .eq("id", objectiveId)
          .eq("user_id", userId)
          .single();

        if (fetchError || !current) {
          return reply.status(404).send(notFound("Objective"));
        }

        fromStatus = current.status as ObjectiveStatus;

        if (fromStatus !== status) {
          try {
            assertValidObjectiveTransition(fromStatus, status as ObjectiveStatus);
          } catch (err: unknown) {
            if (err instanceof DomainTransitionError) {
              return reply.status(400).send(errorBody("INVALID_TRANSITION", err.message));
            }
            throw err;
          }
        }

        updateData.status = status;

        // Set/clear timestamp fields based on target status
        if (status === "completed") {
          updateData.completed_at = new Date().toISOString();
          updateData.archived_at = null;
        } else if (status === "archived") {
          updateData.archived_at = new Date().toISOString();
        } else if (status === "open") {
          updateData.completed_at = null;
          updateData.archived_at = null;
        }
      }

      const { data: updated, error: updateError } = await supabaseAdmin
        .from("objectives")
        .update(updateData)
        .eq("id", objectiveId)
        .eq("user_id", userId)
        .select()
        .single();

      if (updateError) {
        if (updateError.code === "PGRST116") {
          return reply.status(404).send(notFound("Objective"));
        }
        return handleDbError(updateError, reply);
      }

      if (!updated) {
        return reply.status(404).send(notFound("Objective"));
      }

      const updatedRow = updated as ObjectiveRow;

      // Objective-completion touchpoint: create only when transitioning TO completed (ADR-0020).
      // Do not create when editing an already-completed objective (e.g. label change with status: "completed").
      const transitionedToCompleted =
        status !== undefined && fromStatus !== null && fromStatus !== "completed" && status === "completed";
      const transitionedFromCompletedToOpen =
        status !== undefined && fromStatus !== null && fromStatus === "completed" && status === "open";

      if (transitionedToCompleted) {
        const { data: existingTp } = await supabaseAdmin
          .from("touchpoints")
          .select("id")
          .eq("objective_id", objectiveId)
          .eq("user_id", userId)
          .maybeSingle();
        if (!existingTp) {
          const completedAt = updatedRow.completed_at ?? new Date().toISOString();
          const label = (updatedRow.label ?? "").trim() || "Objective";
          const note = `Completed "${label}"`;
          await supabaseAdmin.from("touchpoints").insert({
            thread_id: updatedRow.thread_id,
            user_id: userId,
            timestamp: completedAt,
            source: "objective",
            objective_id: objectiveId,
            note,
          });
          await supabaseAdmin
            .from("threads")
            .update({ last_touched_at: completedAt })
            .eq("id", updatedRow.thread_id)
            .eq("user_id", userId)
            .or(`last_touched_at.lt.${completedAt},last_touched_at.is.null`);
        }
      } else if (transitionedFromCompletedToOpen) {
        const { data: tp } = await supabaseAdmin
            .from("touchpoints")
            .select("id")
            .eq("objective_id", objectiveId)
            .eq("user_id", userId)
            .maybeSingle();
        if (tp) {
          await supabaseAdmin.from("touchpoints").delete().eq("id", tp.id).eq("user_id", userId);
          await recomputeThreadLastTouched(updatedRow.thread_id, userId);
        }
      }

      return { data: mapObjective(updatedRow) };
    }
  );

  // ── Delete objective ─────────────────────
  app.delete<{ Params: { objectiveId: string } }>(
    "/objectives/:objectiveId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { objectiveId } = request.params;

      const { data: existing } = await supabaseAdmin
        .from("objectives")
        .select("id")
        .eq("id", objectiveId)
        .eq("user_id", userId)
        .single();

      if (!existing) {
        return reply.status(404).send(notFound("Objective"));
      }

      const { error } = await supabaseAdmin
        .from("objectives")
        .delete()
        .eq("id", objectiveId)
        .eq("user_id", userId);

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(204).send();
    }
  );
}
