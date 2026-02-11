import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestContext, destroyTestContext } from "../test-helpers.js";

describe("touchpoints endpoints", () => {
  let app: FastifyInstance;
  let authHeader: { authorization: string };
  let userId: string;
  let activityId: string;

  beforeAll(async () => {
    const ctx = await createTestContext();
    app = ctx.app;
    authHeader = ctx.authHeader;
    userId = ctx.userId;

    // Create a parent activity
    const actRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Meditation", state: "active" },
    });
    activityId = actRes.json().data.id;
  });

  afterAll(async () => {
    await destroyTestContext({ app, userId });
  });

  // ── Auth guard ───────────────────────────
  it("rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/touchpoints" });
    expect(res.statusCode).toBe(401);
  });

  // ── CREATE ───────────────────────────────
  it("creates a touchpoint", async () => {
    const ts = new Date().toISOString();
    const res = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: {
        activityId,
        timestamp: ts,
        source: "manual",
        note: "10 minutes morning session",
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.activityId).toBe(activityId);
    expect(body.data.source).toBe("manual");
    expect(body.data.note).toBe("10 minutes morning session");
    expect(body.data.userId).toBe(userId);
    expect(body.data.id).toBeDefined();
  });

  it("updates activity lastTouchedAt on touchpoint creation", async () => {
    const ts = new Date().toISOString();
    await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: ts, source: "manual" },
    });

    const actRes = await app.inject({
      method: "GET",
      url: `/activities/${activityId}`,
      headers: authHeader,
    });
    expect(actRes.json().data.lastTouchedAt).toBeDefined();
  });

  it("rejects creation with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects creation with invalid source", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "invalid" },
    });
    expect(res.statusCode).toBe(400);
  });

  // ── LIST ─────────────────────────────────
  it("lists touchpoints for the authenticated user", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/touchpoints",
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it("filters touchpoints by activityId", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/touchpoints?activityId=${activityId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const tp of body.data) {
      expect(tp.activityId).toBe(activityId);
    }
  });

  // ── GET BY ID ────────────────────────────
  it("gets a touchpoint by ID", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual", note: "quick check" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "GET",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.id).toBe(touchpointId);
    expect(res.json().data.note).toBe("quick check");
  });

  it("returns 404 for non-existent touchpoint", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/touchpoints/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });

  // ── DELETE (append-only guard) ───────────
  it("rejects touchpoint deletion (append-only)", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "DELETE",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toMatch(/append-only/);
  });
});
