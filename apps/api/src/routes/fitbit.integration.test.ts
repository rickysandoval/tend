/**
 * Integration tests for Fitbit OAuth routes.
 *
 * Since we can't make real Fitbit API calls in tests, we focus on:
 *  - Auth enforcement
 *  - Graceful degradation when Fitbit is not configured
 *  - Status/disconnect for token management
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

describe("GET /fitbit/consent-url", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/fitbit/consent-url" });
    expect(res.statusCode).toBe(401);
  });

  it("returns 503 when Fitbit is not configured (no env vars in test)", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/fitbit/consent-url",
      headers: authHeader,
    });
    // In test env, FITBIT_CLIENT_ID and FITBIT_CLIENT_SECRET are empty
    expect(res.statusCode).toBe(503);
    const body = res.json();
    expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
  });
});

describe("POST /fitbit/callback", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/fitbit/callback",
      payload: { code: "test" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("returns 503 when Fitbit is not configured", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/fitbit/callback",
      headers: authHeader,
      payload: { code: "test" },
    });
    expect(res.statusCode).toBe(503);
  });
});

describe("GET /fitbit/status", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/fitbit/status" });
    expect(res.statusCode).toBe(401);
  });

  it("returns disconnected status when no tokens exist", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/fitbit/status",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.connected).toBe(false);
  });
});

describe("POST /fitbit/disconnect", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({ method: "POST", url: "/fitbit/disconnect" });
    expect(res.statusCode).toBe(401);
  });

  it("succeeds even when no tokens exist (idempotent)", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/fitbit/disconnect",
      headers: authHeader,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.connected).toBe(false);
  });
});
