/**
 * Integration tests for calendar routes.
 *
 * Tests the consent URL, callback, status, disconnect, and events endpoints.
 * Since we can't make real Google API calls in tests, we focus on:
 *  - Auth enforcement
 *  - Graceful degradation when Google is not configured
 *  - Status/disconnect for token management
 *  - Events returning empty when no tokens are stored
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestContext, destroyTestContext } from "../test-helpers.js";
import type { FastifyInstance } from "fastify";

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

describe("GET /calendar/consent-url", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/calendar/consent-url" });
    expect(res.statusCode).toBe(401);
  });

  it("returns 503 when Google is not configured (no env vars in test)", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/calendar/consent-url",
      headers: authHeader,
    });
    // In test env, GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are empty
    expect(res.statusCode).toBe(503);
    const body = res.json();
    expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
  });
});

describe("POST /calendar/callback", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/calendar/callback",
      payload: { code: "test" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("returns 503 when Google is not configured", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/calendar/callback",
      headers: authHeader,
      payload: { code: "test-code" },
    });
    expect(res.statusCode).toBe(503);
  });
});

describe("GET /calendar/status", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/calendar/status" });
    expect(res.statusCode).toBe(401);
  });

  it("returns connected:false when no tokens stored", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/calendar/status",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.connected).toBe(false);
  });
});

describe("POST /calendar/disconnect", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/calendar/disconnect",
    });
    expect(res.statusCode).toBe(401);
  });

  it("returns connected:false after disconnect (idempotent)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/calendar/disconnect",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.connected).toBe(false);
  });
});

describe("GET /calendar/events", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/calendar/events" });
    expect(res.statusCode).toBe(401);
  });

  it("returns empty events and connected:false when no calendar connected", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/calendar/events",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data).toEqual([]);
    expect(body.connected).toBe(false);
  });
});
