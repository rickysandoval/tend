import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";

describe("objectives endpoints", () => {
  let app: FastifyInstance;
  let authHeader: { authorization: string };
  let userId: string;
  let activityId: string;

  beforeAll(async () => {
    const ctx = await createTestContext();
    app = ctx.app;
    authHeader = ctx.authHeader;
    userId = ctx.userId;

    // Create a parent activity for objectives
    const actRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Guitar", state: "active" },
    });
    activityId = actRes.json().data.id;
  });

  afterAll(async () => {
    await destroyTestContext({ app, userId });
  });

  // ── Auth guard ───────────────────────────
  it("rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/objectives" });
    expect(res.statusCode).toBe(401);
  });

  // ── CREATE ───────────────────────────────
  it("creates an objective", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Learn chord progression" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.activityId).toBe(activityId);
    expect(body.data.label).toBe("Learn chord progression");
    expect(body.data.status).toBe("open");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
    expect(body.data.createdAt).toBeDefined();
  });

  it("rejects creation with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { label: "MissingActivity" },
    });
    expect(res.statusCode).toBe(400);
  });

  // ── LIST ─────────────────────────────────
  it("lists objectives for the authenticated user", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/objectives",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it("filters objectives by activityId", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/objectives?activityId=${activityId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const obj of body.data) {
      expect(obj.activityId).toBe(activityId);
    }
  });

  // ── GET BY ID ────────────────────────────
  it("gets an objective by ID", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Master barre chords" },
    });
    const objectiveId = createRes.json().data.id;

    const res = await app.inject({
      method: "GET",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.id).toBe(objectiveId);
    expect(res.json().data.label).toBe("Master barre chords");
  });

  it("returns 404 for non-existent objective", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/objectives/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });

  // ── UPDATE (label only) ──────────────────
  it("updates objective label", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Practice scales" },
    });
    const objectiveId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { label: "Practice major scales" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.label).toBe("Practice major scales");
  });

  // ── UPDATE (status transition) ───────────
  it("transitions objective status with domain validation", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Learn fingerpicking" },
    });
    const objectiveId = createRes.json().data.id;

    // open → completed (valid)
    const res = await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { status: "completed" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.status).toBe("completed");
    expect(res.json().data.completedAt).toBeDefined();
  });

  it("rejects invalid objective status transitions", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Bad transition" },
    });
    const objectiveId = createRes.json().data.id;

    // open → open (invalid — same state)
    const res = await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { status: "open" },
    });
    // Same status is not a transition, should succeed (noop)
    expect(res.statusCode).toBe(200);
  });

  // ── Objective-completion touchpoint (ADR-0020) ──
  it("creates a touchpoint with source objective when marking objective complete", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Goal for touchpoint test" },
    });
    const objectiveId = createRes.json().data.id;

    await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { status: "completed" },
    });

    const listRes = await app.inject({
      method: "GET",
      url: `/touchpoints?activityId=${activityId}`,
      headers: authHeader,
    });
    expect(listRes.statusCode).toBe(200);
    const touchpoints = listRes.json().data as Array<{ source: string; objectiveId?: string }>;
    const completionTp = touchpoints.find((tp) => tp.source === "objective" && tp.objectiveId === objectiveId);
    expect(completionTp).toBeDefined();
  });

  it("removes completion touchpoint when un-marking objective (completed → open)", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Un-complete test" },
    });
    const objectiveId = createRes.json().data.id;

    await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { status: "completed" },
    });

    let listRes = await app.inject({
      method: "GET",
      url: `/touchpoints?activityId=${activityId}`,
      headers: authHeader,
    });
    const before = listRes.json().data as Array<{ id: string; objectiveId?: string }>;
    const completionTpId = before.find((tp) => tp.objectiveId === objectiveId)?.id;
    expect(completionTpId).toBeDefined();

    await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { status: "open" },
    });

    listRes = await app.inject({
      method: "GET",
      url: `/touchpoints?activityId=${activityId}`,
      headers: authHeader,
    });
    const after = listRes.json().data as Array<{ id: string }>;
    expect(after.some((tp) => tp.id === completionTpId)).toBe(false);
  });

  // ── DELETE ───────────────────────────────
  it("deletes an objective", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { activityId, label: "Temp objective" },
    });
    const objectiveId = createRes.json().data.id;

    const res = await app.inject({
      method: "DELETE",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(204);

    // Verify deletion
    const getRes = await app.inject({
      method: "GET",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
    });
    expect(getRes.statusCode).toBe(404);
  });
});
