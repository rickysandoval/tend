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

  it("filters touchpoints by since (timestamp >= since)", async () => {
    const now = new Date();
    const fiveDaysAgo = new Date(now);
    fiveDaysAgo.setUTCDate(fiveDaysAgo.getUTCDate() - 5);
    const sinceIso = fiveDaysAgo.toISOString();

    const res = await app.inject({
      method: "GET",
      url: `/touchpoints?since=${encodeURIComponent(sinceIso)}&limit=50`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    for (const tp of body.data) {
      expect(tp.timestamp >= sinceIso).toBe(true);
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

  // ── PATCH (edit note & timestamp) ───────
  it("updates touchpoint note via PATCH", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual", note: "original" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
      payload: { note: "edited note" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.note).toBe("edited note");
    expect(res.json().data.id).toBe(touchpointId);
  });

  it("updates touchpoint timestamp via PATCH", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: "2026-01-01T00:00:00Z", source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    const newTs = "2026-02-10T15:30:00Z";
    const res = await app.inject({
      method: "PATCH",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
      payload: { timestamp: newTs },
    });
    expect(res.statusCode).toBe(200);
    // Timestamps are normalized to full ISO 8601 with milliseconds
    expect(res.json().data.timestamp).toBe(new Date(newTs).toISOString());
  });

  it("rejects PATCH with source field (immutable)", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
      payload: { source: "mva" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toMatch(/source.*immutable/i);
  });

  it("rejects PATCH with activityId field (immutable)", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
      payload: { activityId: "00000000-0000-0000-0000-000000000000" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toMatch(/activityId.*immutable/i);
  });

  it("rejects PATCH with empty body", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "PATCH",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
      payload: {},
    });
    expect(res.statusCode).toBe(400);
  });

  it("returns 404 for PATCH on non-existent touchpoint", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/touchpoints/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
      payload: { note: "test" },
    });
    expect(res.statusCode).toBe(404);
  });

  // ── DELETE ────────────────────────────────
  it("deletes a touchpoint and returns 204", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId, timestamp: new Date().toISOString(), source: "manual", note: "to be deleted" },
    });
    const touchpointId = createRes.json().data.id;

    const res = await app.inject({
      method: "DELETE",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
    });
    expect(res.statusCode).toBe(204);

    const getRes = await app.inject({
      method: "GET",
      url: `/touchpoints/${touchpointId}`,
      headers: authHeader,
    });
    expect(getRes.statusCode).toBe(404);
  });

  it("recomputes activity lastTouchedAt after touchpoint delete", async () => {
    const actRes = await app.inject({
      method: "POST",
      url: "/activities",
      headers: authHeader,
      payload: { name: "Recompute test activity", state: "active" },
    });
    const recomputeActivityId = actRes.json().data.id;

    const oldTs = "2026-01-01T10:00:00Z";
    const newTs = "2026-01-02T12:00:00Z";
    await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId: recomputeActivityId, timestamp: oldTs, source: "manual" },
    });
    const createRes = await app.inject({
      method: "POST",
      url: "/touchpoints",
      headers: authHeader,
      payload: { activityId: recomputeActivityId, timestamp: newTs, source: "manual" },
    });
    const touchpointId = createRes.json().data.id;

    await app.inject({ method: "DELETE", url: `/touchpoints/${touchpointId}`, headers: authHeader });

    const actAfter = await app.inject({
      method: "GET",
      url: `/activities/${recomputeActivityId}`,
      headers: authHeader,
    });
    expect(new Date(actAfter.json().data.lastTouchedAt).getTime()).toBe(new Date(oldTs).getTime());
  });

  it("returns 404 for DELETE on non-existent touchpoint", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: "/touchpoints/00000000-0000-0000-0000-000000000000",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(404);
  });
});
