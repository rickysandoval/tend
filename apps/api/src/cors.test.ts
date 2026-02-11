/**
 * CORS preflight tests.
 *
 * Verifies that the @fastify/cors configuration allows all HTTP methods
 * the API uses. These tests exist because app.inject() in route tests
 * bypasses the network layer entirely — it never triggers an OPTIONS
 * preflight, so CORS misconfigurations (like missing PATCH) go undetected.
 *
 * This test caught a real bug: @fastify/cors v11 defaulted to
 * GET,HEAD,POST only, blocking PATCH/PUT/DELETE from browser clients.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "./server.js";

describe("CORS preflight", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
  });

  afterAll(async () => {
    await app.close();
  });

  const REQUIRED_METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE"];

  for (const method of REQUIRED_METHODS) {
    it(`allows ${method} in preflight response`, async () => {
      const res = await app.inject({
        method: "OPTIONS",
        url: "/activities",
        headers: {
          origin: "http://localhost:8081",
          "access-control-request-method": method,
          "access-control-request-headers": "Content-Type, Authorization",
        },
      });

      expect(res.statusCode).toBe(204);

      const allowedMethods = res.headers["access-control-allow-methods"];
      expect(allowedMethods).toBeDefined();
      expect(String(allowedMethods).toUpperCase()).toContain(method);
    });
  }

  it("includes Access-Control-Allow-Origin header", async () => {
    const res = await app.inject({
      method: "OPTIONS",
      url: "/activities",
      headers: {
        origin: "http://localhost:8081",
        "access-control-request-method": "PATCH",
        "access-control-request-headers": "Content-Type, Authorization",
      },
    });

    expect(res.headers["access-control-allow-origin"]).toBeDefined();
  });

  it("allows Authorization and Content-Type headers", async () => {
    const res = await app.inject({
      method: "OPTIONS",
      url: "/activities",
      headers: {
        origin: "http://localhost:8081",
        "access-control-request-method": "PATCH",
        "access-control-request-headers": "Content-Type, Authorization",
      },
    });

    const allowedHeaders = String(
      res.headers["access-control-allow-headers"] ?? ""
    ).toLowerCase();
    expect(allowedHeaders).toContain("content-type");
    expect(allowedHeaders).toContain("authorization");
  });
});
