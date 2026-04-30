import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";

describe("threads endpoints", () => {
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
  it("rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/threads" });
    expect(res.statusCode).toBe(401);
  });

  // ── CREATE ───────────────────────────────
  it("creates a thread", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Guitar", state: "active" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.name).toBe("Guitar");
    expect(body.data.state).toBe("active");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
    expect(body.data.createdAt).toBeDefined();
    expect(body.data.updatedAt).toBeDefined();
  });

  it("rejects creation with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "NoState" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects creation with invalid state", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "BadState", state: "invalid" },
    });
    expect(res.statusCode).toBe(400);
  });

  // ── LIST ─────────────────────────────────
  it("lists threads for the authenticated user", async () => {
    // Create a couple of threads first
    await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Cooking", state: "idea" },
    });

    const res = await app.inject({
      method: "GET",
      url: "/threads",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.meta.limit).toBe(20);
    expect(body.meta.offset).toBe(0);
    expect(body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it("filters threads by state", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/threads?state=idea",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const t of body.data) {
      expect(t.state).toBe("idea");
    }
  });

  // ── GET BY ID ────────────────────────────
  it("gets a thread by ID", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Reading", state: "active" },
    });
    const threadId = createRes.json().data.id;

    const res = await app.inject({
      method: "GET",
      url: `/threads/${threadId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.id).toBe(threadId);
    expect(res.json().data.name).toBe("Reading");
  });

  it("returns 404 for non-existent thread", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/threads/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });

  // ── UPDATE ───────────────────────────────
  it("updates a thread", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Yoga", state: "active" },
    });
    const threadId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/threads/${threadId}`,
      headers: authHeader,
      payload: { name: "Morning Yoga", gentleIntervalDays: 3 },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("Morning Yoga");
    expect(res.json().data.gentleIntervalDays).toBe(3);
  });

  it("returns 404 when updating non-existent thread", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/threads/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
      payload: { name: "Ghost" },
    });
    expect(res.statusCode).toBe(404);
  });

  // ── DELETE ───────────────────────────────
  it("deletes a thread", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Temp", state: "idea" },
    });
    const threadId = createRes.json().data.id;

    const res = await app.inject({
      method: "DELETE",
      url: `/threads/${threadId}`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(204);

    // Verify deletion
    const getRes = await app.inject({
      method: "GET",
      url: `/threads/${threadId}`,
      headers: authHeader,
    });
    expect(getRes.statusCode).toBe(404);
  });

  // ── TRANSITIONS ──────────────────────────
  it("transitions thread state using domain rules", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Piano", state: "idea" },
    });
    const threadId = createRes.json().data.id;

    // idea -> active (valid)
    const transRes = await app.inject({
      method: "POST",
      url: `/threads/${threadId}/transitions`,
      headers: authHeader,
      payload: { toState: "active" },
    });
    expect(transRes.statusCode).toBe(200);
    expect(transRes.json().data.state).toBe("active");

    // active -> completed (valid)
    const transRes2 = await app.inject({
      method: "POST",
      url: `/threads/${threadId}/transitions`,
      headers: authHeader,
      payload: { toState: "completed" },
    });
    expect(transRes2.statusCode).toBe(200);
    expect(transRes2.json().data.state).toBe("completed");
  });

  it("rejects invalid state transitions", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/threads",
      headers: authHeader,
      payload: { name: "Chess", state: "idea" },
    });
    const threadId = createRes.json().data.id;

    // idea -> completed (invalid)
    const res = await app.inject({
      method: "POST",
      url: `/threads/${threadId}/transitions`,
      headers: authHeader,
      payload: { toState: "completed" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("INVALID_TRANSITION");
  });

  it("returns 404 for transition on non-existent thread", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/threads/00000000-0000-0000-0000-000000000000/transitions",
      headers: authHeader,
      payload: { toState: "active" },
    });
    expect(res.statusCode).toBe(404);
  });

  // ── MERGE ────────────────────────────────
  it("merges source threads into target: moves touchpoints and objectives, archives sources", async () => {
    // Create target and two source threads
    const targetRes = await app.inject({
      method: "POST", url: "/threads", headers: authHeader,
      payload: { name: "Merge Target", state: "active" },
    });
    const targetId = targetRes.json().data.id;

    const src1Res = await app.inject({
      method: "POST", url: "/threads", headers: authHeader,
      payload: { name: "Merge Source 1", state: "active" },
    });
    const src1Id = src1Res.json().data.id;

    const src2Res = await app.inject({
      method: "POST", url: "/threads", headers: authHeader,
      payload: { name: "Merge Source 2", state: "active" },
    });
    const src2Id = src2Res.json().data.id;

    // Add touchpoint to src1
    await app.inject({
      method: "POST", url: "/touchpoints", headers: authHeader,
      payload: { threadId: src1Id, timestamp: new Date().toISOString(), source: "manual" },
    });

    // Add objective to src2
    await app.inject({
      method: "POST", url: "/objectives", headers: authHeader,
      payload: { threadId: src2Id, label: "Merged objective" },
    });

    // Merge
    const mergeRes = await app.inject({
      method: "POST",
      url: `/threads/${targetId}/merge`,
      headers: authHeader,
      payload: { sourceThreadIds: [src1Id, src2Id] },
    });
    expect(mergeRes.statusCode).toBe(200);
    expect(mergeRes.json().data.id).toBe(targetId);

    // Source threads should be archived
    const s1 = await app.inject({ method: "GET", url: `/threads/${src1Id}`, headers: authHeader });
    expect(s1.json().data.state).toBe("archived");
    const s2 = await app.inject({ method: "GET", url: `/threads/${src2Id}`, headers: authHeader });
    expect(s2.json().data.state).toBe("archived");

    // Touchpoints should now belong to target
    const tpRes = await app.inject({
      method: "GET", url: `/touchpoints?threadId=${targetId}`, headers: authHeader,
    });
    expect(tpRes.json().data.length).toBeGreaterThanOrEqual(1);

    // Objectives should now belong to target
    const objRes = await app.inject({
      method: "GET", url: `/objectives?threadId=${targetId}`, headers: authHeader,
    });
    expect(objRes.json().data.some((o: { label: string }) => o.label === "Merged objective")).toBe(true);
  });

  it("merge rejects empty sourceThreadIds", async () => {
    const createRes = await app.inject({
      method: "POST", url: "/threads", headers: authHeader,
      payload: { name: "Merge Empty Test", state: "active" },
    });
    const targetId = createRes.json().data.id;

    const res = await app.inject({
      method: "POST",
      url: `/threads/${targetId}/merge`,
      headers: authHeader,
      payload: { sourceThreadIds: [] },
    });
    expect(res.statusCode).toBe(400);
  });

  it("merge rejects sourceId equal to targetId", async () => {
    const createRes = await app.inject({
      method: "POST", url: "/threads", headers: authHeader,
      payload: { name: "Merge Self Test", state: "active" },
    });
    const targetId = createRes.json().data.id;

    const res = await app.inject({
      method: "POST",
      url: `/threads/${targetId}/merge`,
      headers: authHeader,
      payload: { sourceThreadIds: [targetId] },
    });
    expect(res.statusCode).toBe(400);
  });

  it("merge returns 404 for non-existent target thread", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/threads/00000000-0000-0000-0000-000000000000/merge",
      headers: authHeader,
      payload: { sourceThreadIds: ["00000000-0000-0000-0000-000000000001"] },
    });
    expect(res.statusCode).toBe(404);
  });
});
