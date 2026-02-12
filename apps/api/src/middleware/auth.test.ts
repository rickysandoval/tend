import { describe, it, expect, beforeAll, vi } from "vitest";

const TEST_JWT_SECRET =
  "super-secret-jwt-token-with-at-least-32-characters-long";

// Pin the JWT secret before config.ts is evaluated so the test is
// environment-independent (works on Railway where the real secret is set).
vi.hoisted(() => {
  process.env.SUPABASE_JWT_SECRET =
    "super-secret-jwt-token-with-at-least-32-characters-long";
});

import jwt from "jsonwebtoken";
import { buildServer } from "../server.js";
import type { FastifyInstance } from "fastify";

function makeToken(
  payload: Record<string, unknown>,
  secret = TEST_JWT_SECRET
): string {
  return jwt.sign(payload, secret, { algorithm: "HS256" });
}

describe("auth middleware", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
  });

  it("rejects requests with no Authorization header", async () => {
    const res = await app.inject({ method: "GET", url: "/me" });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe("UNAUTHORIZED");
  });

  it("rejects requests with malformed Authorization header", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/me",
      headers: { authorization: "Token abc123" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("rejects requests with an invalid/expired token", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/me",
      headers: { authorization: "Bearer not.a.real.token" },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.message).toMatch(/Invalid or expired/);
  });

  it("rejects tokens signed with the wrong secret", async () => {
    const token = makeToken(
      { sub: "user-1", email: "a@b.com", role: "authenticated" },
      "wrong-secret-that-is-at-least-32-characters"
    );
    const res = await app.inject({
      method: "GET",
      url: "/me",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.statusCode).toBe(401);
  });

  it("allows requests with a valid token and attaches user context", async () => {
    const token = makeToken({
      sub: "user-123",
      email: "test@example.com",
      role: "authenticated",
    });
    const res = await app.inject({
      method: "GET",
      url: "/me",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.user.id).toBe("user-123");
    expect(body.user.email).toBe("test@example.com");
    expect(body.user.role).toBe("authenticated");
  });
});
