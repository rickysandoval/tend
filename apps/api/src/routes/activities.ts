import type { FastifyInstance } from "fastify";
import {
  assertValidActivityTransition,
  DomainTransitionError,
  type ActivityState,
  validateActivityName,
  validateCategory,
} from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapActivity, type ActivityRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError, errorBody } from "../lib/errors.js";

// ────────────────────────────────────────────
// Activities CRUD + Transitions
// ────────────────────────────────────────────

export async function activityRoutes(app: FastifyInstance): Promise<void> {
  // ── List activities ──────────────────────
  app.get<{ Querystring: { state?: string; lifeAreaId?: string; limit?: string; offset?: string } }>(
    "/activities",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const limit = Math.min(Math.max(parseInt(request.query.limit ?? "20", 10) || 20, 1), 100);
      const offset = Math.max(parseInt(request.query.offset ?? "0", 10) || 0, 0);
      const stateFilter = request.query.state as ActivityState | undefined;
      const lifeAreaIdFilter = request.query.lifeAreaId;

      let query = supabaseAdmin
        .from("activities")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (stateFilter) {
        query = query.eq("state", stateFilter);
      }

      if (lifeAreaIdFilter) {
        query = query.eq("life_area_id", lifeAreaIdFilter);
      }

      const { data, count, error } = await query;

      if (error) {
        return handleDbError(error, reply);
      }

      return {
        data: (data as ActivityRow[]).map(mapActivity),
        meta: { limit, offset, total: count ?? 0 },
      };
    }
  );

  // ── Create activity ──────────────────────
  app.post<{ Body: { name: string; state: string; category?: string; lifeAreaId?: string; gentleIntervalDays?: number } }>(
    "/activities",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { name, state, category, lifeAreaId, gentleIntervalDays } = request.body;

      if (!state) {
        return reply.status(400).send(badRequest("state is required."));
      }
      const nameResult = validateActivityName(name ?? "");
      if (!nameResult.ok) {
        return reply.status(400).send(badRequest(nameResult.error));
      }
      const categoryResult = validateCategory(category);
      if (!categoryResult.ok) {
        return reply.status(400).send(badRequest(categoryResult.error));
      }

      const validStates: ActivityState[] = ["idea", "active", "completed", "archived"];
      if (!validStates.includes(state as ActivityState)) {
        return reply.status(400).send(badRequest(`Invalid state: ${state}`));
      }

      const insertData: Record<string, unknown> = {
        user_id: userId,
        name: nameResult.value,
        state,
      };
      if (categoryResult.value !== "") insertData.category = categoryResult.value;
      if (lifeAreaId !== undefined) insertData.life_area_id = lifeAreaId;
      if (gentleIntervalDays !== undefined) insertData.gentle_interval_days = gentleIntervalDays;

      const { data, error } = await supabaseAdmin
        .from("activities")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(201).send({ data: mapActivity(data as ActivityRow) });
    }
  );

  // ── Get activity by ID ───────────────────
  app.get<{ Params: { activityId: string } }>(
    "/activities/:activityId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { activityId } = request.params;

      const { data, error } = await supabaseAdmin
        .from("activities")
        .select("*")
        .eq("id", activityId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Activity"));
      }

      return { data: mapActivity(data as ActivityRow) };
    }
  );

  // ── Update activity ──────────────────────
  app.patch<{
    Params: { activityId: string };
    Body: { name?: string; category?: string; lifeAreaId?: string | null; gentleIntervalDays?: number };
  }>(
    "/activities/:activityId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { activityId } = request.params;
      const { name, category, lifeAreaId, gentleIntervalDays } = request.body;

      const updateData: Record<string, unknown> = {};
      if (name !== undefined) {
        const r = validateActivityName(name);
        if (!r.ok) return reply.status(400).send(badRequest(r.error));
        updateData.name = r.value;
      }
      if (category !== undefined) {
        const r = validateCategory(category);
        if (!r.ok) return reply.status(400).send(badRequest(r.error));
        updateData.category = r.value === "" ? null : r.value;
      }
      if (lifeAreaId !== undefined) updateData.life_area_id = lifeAreaId;
      if (gentleIntervalDays !== undefined) updateData.gentle_interval_days = gentleIntervalDays;

      if (Object.keys(updateData).length === 0) {
        return reply.status(400).send(badRequest("No fields to update."));
      }

      const { data, error } = await supabaseAdmin
        .from("activities")
        .update(updateData)
        .eq("id", activityId)
        .eq("user_id", userId)
        .select()
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return reply.status(404).send(notFound("Activity"));
        }
        return handleDbError(error, reply);
      }

      if (!data) {
        return reply.status(404).send(notFound("Activity"));
      }

      return { data: mapActivity(data as ActivityRow) };
    }
  );

  // ── Delete activity ──────────────────────
  app.delete<{ Params: { activityId: string } }>(
    "/activities/:activityId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { activityId } = request.params;

      // Check existence first
      const { data: existing } = await supabaseAdmin
        .from("activities")
        .select("id")
        .eq("id", activityId)
        .eq("user_id", userId)
        .single();

      if (!existing) {
        return reply.status(404).send(notFound("Activity"));
      }

      const { error } = await supabaseAdmin
        .from("activities")
        .delete()
        .eq("id", activityId)
        .eq("user_id", userId);

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(204).send();
    }
  );

  // ── Transition activity state ────────────
  app.post<{
    Params: { activityId: string };
    Body: { toState: string };
  }>(
    "/activities/:activityId/transitions",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { activityId } = request.params;
      const { toState } = request.body;

      if (!toState) {
        return reply.status(400).send(badRequest("toState is required."));
      }

      // 1. Fetch current activity
      const { data: current, error: fetchError } = await supabaseAdmin
        .from("activities")
        .select("*")
        .eq("id", activityId)
        .eq("user_id", userId)
        .single();

      if (fetchError || !current) {
        return reply.status(404).send(notFound("Activity"));
      }

      const fromState = current.state as ActivityState;

      // 2. Validate transition using domain rules
      try {
        assertValidActivityTransition(fromState, toState as ActivityState);
      } catch (err: unknown) {
        if (err instanceof DomainTransitionError) {
          return reply.status(400).send(errorBody("INVALID_TRANSITION", err.message));
        }
        throw err;
      }

      // 3. Update activity state
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("activities")
        .update({ state: toState })
        .eq("id", activityId)
        .eq("user_id", userId)
        .select()
        .single();

      if (updateError) {
        return handleDbError(updateError, reply);
      }

      // 4. Record transition in audit table
      await supabaseAdmin.from("activity_state_transitions").insert({
        activity_id: activityId,
        user_id: userId,
        from_state: fromState,
        to_state: toState,
      });

      return { data: mapActivity(updated as ActivityRow) };
    }
  );
}
