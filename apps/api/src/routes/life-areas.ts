import type { FastifyInstance } from "fastify";
import { validateLifeAreaName, validateLifeAreaColor } from "@tldr/domain";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { mapLifeArea, type LifeAreaRow } from "../lib/mappers.js";
import { notFound, badRequest, handleDbError } from "../lib/errors.js";

// ────────────────────────────────────────────
// Life Areas CRUD (subset: list, create, get)
// ────────────────────────────────────────────

export async function lifeAreaRoutes(app: FastifyInstance): Promise<void> {
  // ── List life areas ───────────────────────
  app.get<{ Querystring: { limit?: string; offset?: string } }>(
    "/life-areas",
    { preHandler: [requireAuth] },
    async (request, _reply) => {
      const userId = request.user!.id;
      const limit = Math.min(Math.max(parseInt(request.query.limit ?? "50", 10) || 50, 1), 100);
      const offset = Math.max(parseInt(request.query.offset ?? "0", 10) || 0, 0);

      const { data, count, error } = await supabaseAdmin
        .from("life_areas")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("sort_order", { ascending: true, nullsFirst: false })
        .order("name", { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) {
        return handleDbError(error, _reply);
      }

      return {
        data: (data as LifeAreaRow[]).map(mapLifeArea),
        meta: { limit, offset, total: count ?? 0 },
      };
    }
  );

  // ── Create life area (idempotent by name) ─
  app.post<{ Body: { name: string; color?: string } }>(
    "/life-areas",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { name, color } = request.body;

      const nameResult = validateLifeAreaName(name ?? "");
      if (!nameResult.ok) {
        return reply.status(400).send(badRequest(nameResult.error));
      }
      const colorResult = validateLifeAreaColor(color);
      if (!colorResult.ok) {
        return reply.status(400).send(badRequest(colorResult.error));
      }

      const trimmedName = nameResult.value;

      // Check for existing area with same name (case-insensitive)
      const { data: existing } = await supabaseAdmin
        .from("life_areas")
        .select("*")
        .eq("user_id", userId)
        .ilike("name", trimmedName)
        .limit(1)
        .single();

      if (existing) {
        // Idempotent: return existing area
        return reply.status(200).send({ data: mapLifeArea(existing as LifeAreaRow) });
      }

      // Create new life area
      const insertData: Record<string, unknown> = {
        user_id: userId,
        name: trimmedName,
      };
      if (colorResult.value !== "") insertData.color = colorResult.value;

      const { data, error } = await supabaseAdmin
        .from("life_areas")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        // Handle unique constraint violation (race condition)
        if (error.code === "23505") {
          const { data: raceExisting } = await supabaseAdmin
            .from("life_areas")
            .select("*")
            .eq("user_id", userId)
            .ilike("name", trimmedName)
            .limit(1)
            .single();

          if (raceExisting) {
            return reply.status(200).send({ data: mapLifeArea(raceExisting as LifeAreaRow) });
          }
        }
        return handleDbError(error, reply);
      }

      return reply.status(201).send({ data: mapLifeArea(data as LifeAreaRow) });
    }
  );

  // ── Get life area by ID ───────────────────
  app.get<{ Params: { lifeAreaId: string } }>(
    "/life-areas/:lifeAreaId",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { lifeAreaId } = request.params;

      const { data, error } = await supabaseAdmin
        .from("life_areas")
        .select("*")
        .eq("id", lifeAreaId)
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        return reply.status(404).send(notFound("Life area"));
      }

      return { data: mapLifeArea(data as LifeAreaRow) };
    }
  );
}
