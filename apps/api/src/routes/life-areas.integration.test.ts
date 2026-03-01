import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";
import { supabaseAdmin } from "../lib/supabase.js";

describe("life-areas endpoints", () => {
  let app: FastifyInstance;
  let authHeader: { authorization: string };
  let userId: string;

  beforeAll(async () => {
    const ctx = await createTestContext();
    app = ctx.app;
    authHeader = ctx.authHeader;
    userId = ctx.userId;
  });

  afterAll(async () => {
    await destroyTestContext({ app, userId });
  });

  // ── Auth guard ───────────────────────────
  it("rejects unauthenticated GET /life-areas", async () => {
    const res = await app.inject({ method: "GET", url: "/life-areas" });
    expect(res.statusCode).toBe(401);
  });

  it("rejects unauthenticated POST /life-areas", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      payload: { name: "Music" },
    });
    expect(res.statusCode).toBe(401);
  });

  // ── CREATE ───────────────────────────────
  it("creates a life area", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Music", color: "ocean" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.name).toBe("Music");
    expect(body.data.color).toBe("ocean");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
  });

  it("returns 400 for empty name", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "" },
    });

    expect(res.statusCode).toBe(400);
  });

  it("returns 400 for whitespace-only name", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "   " },
    });

    expect(res.statusCode).toBe(400);
  });

  it("returns 400 for invalid color", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Some Area", color: "notacolor" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain("color");
  });

  it("accepts valid hex and stores it", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Hex Area", color: "#B85A3D" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.color).toBe("#B85A3D");
  });

  it("assigns first palette color when creating without color", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "NoColor First" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.color).toBe("terra");
  });

  it("assigns next available palette and reuses after delete", async () => {
    const a = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "NextAvail A" },
    });
    expect(a.statusCode).toBe(201);
    const colorA = a.json().data.color;
    const idA = a.json().data.id;

    await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "NextAvail B" },
    });

    await supabaseAdmin.from("life_areas").delete().eq("id", idA).eq("user_id", userId);

    const c = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "NextAvail C" },
    });
    expect(c.statusCode).toBe(201);
    expect(c.json().data.color).toBe(colorA);
  });

  // ── IDEMPOTENT CREATE ────────────────────
  it("returns existing life area on duplicate name (idempotent)", async () => {
    // Create the area
    const first = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Health" },
    });
    expect(first.statusCode).toBe(201);
    const firstId = first.json().data.id;

    // Create again with same name (case-insensitive)
    const second = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "health" },
    });
    expect(second.statusCode).toBe(200); // existing returned
    expect(second.json().data.id).toBe(firstId);
  });

  // ── LIST ─────────────────────────────────
  it("lists life areas", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/life-areas",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta.total).toBeGreaterThanOrEqual(2); // Music + Health from above
  });

  // ── GET BY ID ────────────────────────────
  it("gets a life area by ID", async () => {
    // Create one first
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Projects", color: "teal" },
    });
    const areaId = createRes.json().data.id;

    const res = await app.inject({
      method: "GET",
      url: `/life-areas/${areaId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("Projects");
    expect(res.json().data.color).toBe("teal");
  });

  it("returns 404 for non-existent life area", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/life-areas/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(404);
  });

  // ── PATCH ─────────────────────────────────
  it("rejects unauthenticated PATCH /life-areas/:id", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "PatchTarget" },
    });
    const id = createRes.json().data.id;
    const res = await app.inject({
      method: "PATCH",
      url: `/life-areas/${id}`,
      payload: { name: "Updated" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("PATCH updates name only", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Original", color: "sage" },
    });
    const id = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/life-areas/${id}`,
      headers: authHeader,
      payload: { name: "Renamed" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("Renamed");
    expect(res.json().data.color).toBe("sage");
  });

  it("PATCH updates color only", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "ColorOnly", color: "ocean" },
    });
    const id = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/life-areas/${id}`,
      headers: authHeader,
      payload: { color: "plum" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("ColorOnly");
    expect(res.json().data.color).toBe("plum");
  });

  it("PATCH updates both name and color", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Both", color: "amber" },
    });
    const id = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/life-areas/${id}`,
      headers: authHeader,
      payload: { name: "BothUpdated", color: "#B85A3D" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("BothUpdated");
    expect(res.json().data.color).toBe("#B85A3D");
  });

  it("PATCH returns 400 for invalid color", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "InvalidColorTarget" },
    });
    const id = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/life-areas/${id}`,
      headers: authHeader,
      payload: { color: "notacolor" },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain("color");
  });

  it("PATCH returns 404 for non-existent id", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/life-areas/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
      payload: { name: "Noop" },
    });
    expect(res.statusCode).toBe(404);
  });

  it("rejects unauthenticated DELETE /life-areas/:id", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "ToDelete" },
    });
    const id = createRes.json().data.id;
    const res = await app.inject({ method: "DELETE", url: `/life-areas/${id}` });
    expect(res.statusCode).toBe(401);
  });

  it("DELETE returns 204 and removes life area", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "ToDelete" },
    });
    const id = createRes.json().data.id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/life-areas/${id}`,
      headers: authHeader,
    });
    expect(delRes.statusCode).toBe(204);

    const getRes = await app.inject({
      method: "GET",
      url: `/life-areas/${id}`,
      headers: authHeader,
    });
    expect(getRes.statusCode).toBe(404);
  });

  it("DELETE returns 404 for non-existent id", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: "/life-areas/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });

  // ── THREAD INTEGRATION ─────────────────
  it("creates a thread with lifeAreaId", async () => {
    // Create area
    const areaRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Creative" },
    });
    const areaId = areaRes.json().data.id;

    // Create thread with lifeAreaId
    const actRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Painting", state: "active", lifeAreaId: areaId },
    });

    expect(actRes.statusCode).toBe(201);
    expect(actRes.json().data.lifeAreaId).toBe(areaId);
  });

  it("filters threads by lifeAreaId", async () => {
    // Create area
    const areaRes = await app.inject({
      method: "POST",
      url: "/life-areas",
      headers: authHeader,
      payload: { name: "Fitness" },
    });
    const areaId = areaRes.json().data.id;

    // Create thread with area
    await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Running", state: "active", lifeAreaId: areaId },
    });

    // Create thread without area
    await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Cooking", state: "active" },
    });

    // Filter by area
    const res = await app.inject({
      method: "GET",
      url: `/threads?lifeAreaId=${areaId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const threads = res.json().data;
    expect(threads.length).toBeGreaterThanOrEqual(1);
    expect(threads.every((t: { lifeAreaId: string }) => t.lifeAreaId === areaId)).toBe(true);
  });
});
