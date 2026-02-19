import type { FastifyInstance } from "fastify";
import {
  assertValidThreadTransition,
  DomainTransitionError,
  type ThreadState,
  validateThreadName,
  validateCategory,
} from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapThread, type ThreadRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError, errorBody } from "../lib/errors.js";

// ────────────────────────────────────────────
// Threads CRUD + Transitions
// ────────────────────────────────────────────

export async function threadRoutes(app: FastifyInstance): Promise<void> {
  // ── List threads ──────────────────────
  app.get<{ Querystring: { state?: string; lifeAreaId?: string; limit?: string; offset?: string } }>(
    "/threads",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const limit = Math.min(Math.max(parseInt(request.query.limit ?? "20", 10) || 20, 1), 100);
      const offset = Math.max(parseInt(request.query.offset ?? "0", 10) || 0, 0);
      const stateFilter = request.query.state as ThreadState | undefined;
      const lifeAreaIdFilter = request.query.lifeAreaId;

      let query = supabaseAdmin
        .from("threads")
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
        data: (data as ThreadRow[]).map(mapThread),
        meta: { limit, offset, total: count ?? 0 },
      };
    }
  );

  // ── Create thread ──────────────────────
  app.post<{ Body: { name: string; state: string; category?: string; lifeAreaId?: string; gentleIntervalDays?: number } }>(
    "/threads",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { name, state, category, lifeAreaId, gentleIntervalDays } = request.body;

      if (!state) {
        return reply.status(400).send(badRequest("state is required."));
      }
      const nameResult = validateThreadName(name ?? "");
      if (!nameResult.ok) {
        return reply.status(400).send(badRequest(nameResult.error));
      }
      const categoryResult = validateCategory(category);
      if (!categoryResult.ok) {
        return reply.status(400).send(badRequest(categoryResult.error));
      }

      const validStates: ThreadState[] = ["idea", "active", "completed", "archived"];
      if (!validStates.includes(state as ThreadState)) {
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
        .from("threads")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(201).send({ data: mapThread(data as ThreadRow) });
    }
  );

  // ── Get thread by ID ───────────────────
  app.get<{ Params: { threadId: string } }>(
    "/threads/:threadId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { threadId } = request.params;

      const { data, error } = await supabaseAdmin
        .from("threads")
        .select("*")
        .eq("id", threadId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Thread"));
      }

      return { data: mapThread(data as ThreadRow) };
    }
  );

  // ── Update thread ──────────────────────
  app.patch<{
    Params: { threadId: string };
    Body: { name?: string; category?: string; lifeAreaId?: string | null; gentleIntervalDays?: number };
  }>(
    "/threads/:threadId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { threadId } = request.params;
      const { name, category, lifeAreaId, gentleIntervalDays } = request.body;

      const updateData: Record<string, unknown> = {};
      if (name !== undefined) {
        const r = validateThreadName(name);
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
        .from("threads")
        .update(updateData)
        .eq("id", threadId)
        .eq("user_id", userId)
        .select()
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return reply.status(404).send(notFound("Thread"));
        }
        return handleDbError(error, reply);
      }

      if (!data) {
        return reply.status(404).send(notFound("Thread"));
      }

      return { data: mapThread(data as ThreadRow) };
    }
  );

  // ── Delete thread ──────────────────────
  app.delete<{ Params: { threadId: string } }>(
    "/threads/:threadId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { threadId } = request.params;

      // Check existence first
      const { data: existing } = await supabaseAdmin
        .from("threads")
        .select("id")
        .eq("id", threadId)
        .eq("user_id", userId)
        .single();

      if (!existing) {
        return reply.status(404).send(notFound("Thread"));
      }

      const { error } = await supabaseAdmin
        .from("threads")
        .delete()
        .eq("id", threadId)
        .eq("user_id", userId);

      if (error) {
        return handleDbError(error, reply);
      }

      return reply.status(204).send();
    }
  );

  // ── Transition thread state ────────────
  app.post<{
    Params: { threadId: string };
    Body: { toState: string };
  }>(
    "/threads/:threadId/transitions",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { threadId } = request.params;
      const { toState } = request.body;

      if (!toState) {
        return reply.status(400).send(badRequest("toState is required."));
      }

      // 1. Fetch current thread
      const { data: current, error: fetchError } = await supabaseAdmin
        .from("threads")
        .select("*")
        .eq("id", threadId)
        .eq("user_id", userId)
        .single();

      if (fetchError || !current) {
        return reply.status(404).send(notFound("Thread"));
      }

      const fromState = current.state as ThreadState;

      // 2. Validate transition using domain rules
      try {
        assertValidThreadTransition(fromState, toState as ThreadState);
      } catch (err: unknown) {
        if (err instanceof DomainTransitionError) {
          return reply.status(400).send(errorBody("INVALID_TRANSITION", err.message));
        }
        throw err;
      }

      // 3. Update thread state
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("threads")
        .update({ state: toState })
        .eq("id", threadId)
        .eq("user_id", userId)
        .select()
        .single();

      if (updateError) {
        return handleDbError(updateError, reply);
      }

      // 4. Record transition in audit table
      await supabaseAdmin.from("thread_state_transitions").insert({
        thread_id: threadId,
        user_id: userId,
        from_state: fromState,
        to_state: toState,
      });

      return { data: mapThread(updated as ThreadRow) };
    }
  );
}
