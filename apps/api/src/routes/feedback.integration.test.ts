/**
 * Integration tests for POST /feedback.
 *
 * Tests auth enforcement, validation, and happy-path submission.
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

describe("POST /feedback", () => {
  it("returns 401 without auth", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      payload: { message: "test" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("returns 400 when message is missing", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      headers: authHeader,
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("BAD_REQUEST");
  });

  it("returns 400 when message is empty string", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      headers: authHeader,
      payload: { message: "" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("returns 400 when message is whitespace only", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      headers: authHeader,
      payload: { message: "   " },
    });
    expect(res.statusCode).toBe(400);
  });

  it("creates feedback with message only", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      headers: authHeader,
      payload: { message: "Great app!" },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.id).toBeDefined();
    expect(body.createdAt).toBeDefined();
  });

  it("creates feedback with all metadata fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/feedback",
      headers: authHeader,
      payload: {
        message: "The overview screen is wonderful",
        screenContext: "/(tabs)/index",
        appVersion: "1.0.0",
        platform: "android",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.id).toBeDefined();
    expect(body.createdAt).toBeDefined();
  });
});
