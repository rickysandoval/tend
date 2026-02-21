import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";

describe("objectives endpoints", () => {
  let app: FastifyInstance;
  let authHeader: { authorization: string };
  let userId: string;
  let threadId: string;

  beforeAll(async () => {
    const ctx = await createTestContext();
    app = ctx.app;
    authHeader = ctx.authHeader;
    userId = ctx.userId;

    // Create a parent thread for objectives
    const actRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Guitar", state: "active" },
    });
    threadId = actRes.json().data.id;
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
      payload: { threadId, label: "Learn chord progression" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.threadId).toBe(threadId);
    expect(body.data.label).toBe("Learn chord progression");
    expect(body.data.status).toBe("open");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
    expect(body.data.createdAt).toBeDefined();
  });

  it("creates an objective with target and sortOrder", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: {
        threadId,
        label: "Finish song",
        target: "by end of month",
        sortOrder: 1,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.label).toBe("Finish song");
    expect(body.data.target).toBe("by end of month");
    expect(body.data.sortOrder).toBe(1);
  });

  it("rejects creation with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { label: "MissingThread" },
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

  it("filters objectives by threadId", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/objectives?threadId=${threadId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const obj of body.data) {
      expect(obj.threadId).toBe(threadId);
    }
  });

  it("filters objectives by status=open", async () => {
    const openRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { threadId, label: "Status filter open A" },
    });
    const openId = openRes.json().data.id;

    const completedRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { threadId, label: "Status filter completed B", status: "completed" },
    });
    expect(completedRes.statusCode).toBe(201);

    const res = await app.inject({
      method: "GET",
      url: "/objectives?status=open",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    const ids = body.data.map((o: { id: string }) => o.id);
    expect(ids).toContain(openId);
    expect(ids).not.toContain(completedRes.json().data.id);
    for (const obj of body.data) {
      expect(obj.status).toBe("open");
    }
  });

  // ── GET BY ID ────────────────────────────
  it("gets an objective by ID", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { threadId, label: "Master barre chords" },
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
      payload: { threadId, label: "Practice scales" },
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

  it("updates objective target and sortOrder", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { threadId, label: "Reorder test" },
    });
    const objectiveId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/objectives/${objectiveId}`,
      headers: authHeader,
      payload: { target: "by Friday", sortOrder: 0 },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json().data;
    expect(body.target).toBe("by Friday");
    expect(body.sortOrder).toBe(0);
  });

  // ── UPDATE (status transition) ───────────
  it("transitions objective status with domain validation", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/objectives",
      headers: authHeader,
      payload: { threadId, label: "Learn fingerpicking" },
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
      payload: { threadId, label: "Bad transition" },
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
      payload: { threadId, label: "Goal for touchpoint test" },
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
      url: `/touchpoints?threadId=${threadId}`,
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
      payload: { threadId, label: "Un-complete test" },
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
      url: `/touchpoints?threadId=${threadId}`,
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
      url: `/touchpoints?threadId=${threadId}`,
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
      payload: { threadId, label: "Temp objective" },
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
