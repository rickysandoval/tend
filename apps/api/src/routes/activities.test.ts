import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";

describe("activities endpoints", () => {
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
    const res = await app.inject({ method: "GET", url: "/activities" });
    expect(res.statusCode).toBe(401);
  });

  // ── CREATE ───────────────────────────────
  it("creates an activity", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Guitar", state: "active", category: "Creative" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.name).toBe("Guitar");
    expect(body.data.state).toBe("active");
    expect(body.data.category).toBe("Creative");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
    expect(body.data.createdAt).toBeDefined();
    expect(body.data.updatedAt).toBeDefined();
  });

  it("rejects creation with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "NoState" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects creation with invalid state", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "BadState", state: "invalid" },
    });
    expect(res.statusCode).toBe(400);
  });

  // ── LIST ─────────────────────────────────
  it("lists activities for the authenticated user", async () => {
    // Create a couple of activities first
    await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Cooking", state: "idea" },
    });

    const res = await app.inject({
      method: "GET",
      url: "/activities",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.meta.limit).toBe(20);
    expect(body.meta.offset).toBe(0);
    expect(body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it("filters activities by state", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/activities?state=idea",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const act of body.data) {
      expect(act.state).toBe("idea");
    }
  });

  // ── GET BY ID ────────────────────────────
  it("gets an activity by ID", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Reading", state: "active" },
    });
    const activityId = createRes.json().data.id;

    const res = await app.inject({
      method: "GET",
      url: `/activities/${activityId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.id).toBe(activityId);
    expect(res.json().data.name).toBe("Reading");
  });

  it("returns 404 for non-existent activity", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/activities/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });

  // ── UPDATE ───────────────────────────────
  it("updates an activity", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Yoga", state: "active" },
    });
    const activityId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/activities/${activityId}`,
      headers: authHeader,
      payload: { name: "Morning Yoga", gentleIntervalDays: 3 },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.name).toBe("Morning Yoga");
    expect(res.json().data.gentleIntervalDays).toBe(3);
  });

  it("returns 404 when updating non-existent activity", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/activities/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
      payload: { name: "Ghost" },
    });
    expect(res.statusCode).toBe(404);
  });

  // ── DELETE ───────────────────────────────
  it("deletes an activity", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Temp", state: "idea" },
    });
    const activityId = createRes.json().data.id;

    const res = await app.inject({
      method: "DELETE",
      url: `/activities/${activityId}`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(204);

    // Verify deletion
    const getRes = await app.inject({
      method: "GET",
      url: `/activities/${activityId}`,
      headers: authHeader,
    });
    expect(getRes.statusCode).toBe(404);
  });

  // ── TRANSITIONS ──────────────────────────
  it("transitions activity state using domain rules", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Piano", state: "idea" },
    });
    const activityId = createRes.json().data.id;

    // idea → active (valid)
    const transRes = await app.inject({
      method: "POST",
      url: `/activities/${activityId}/transitions`,
      headers: authHeader,
      payload: { toState: "active" },
    });
    expect(transRes.statusCode).toBe(200);
    expect(transRes.json().data.state).toBe("active");

    // active → completed (valid)
    const transRes2 = await app.inject({
      method: "POST",
      url: `/activities/${activityId}/transitions`,
      headers: authHeader,
      payload: { toState: "completed" },
    });
    expect(transRes2.statusCode).toBe(200);
    expect(transRes2.json().data.state).toBe("completed");
  });

  it("rejects invalid state transitions", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Chess", state: "idea" },
    });
    const activityId = createRes.json().data.id;

    // idea → completed (invalid)
    const res = await app.inject({
      method: "POST",
      url: `/activities/${activityId}/transitions`,
      headers: authHeader,
      payload: { toState: "completed" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("INVALID_TRANSITION");
  });

  it("returns 404 for transition on non-existent activity", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/activities/00000000-0000-0000-0000-000000000000/transitions",
      headers: authHeader,
      payload: { toState: "active" },
    });
    expect(res.statusCode).toBe(404);
  });
});
