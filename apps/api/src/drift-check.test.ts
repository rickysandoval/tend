/**
 * Contract-to-implementation drift check.
 *
 * Parses the OpenAPI spec from packages/contracts/openapi.yaml and compares
 * its endpoint definitions against the Fastify route table.
 *
 * Fails if:
 *  - A spec endpoint is missing from the implementation
 *  - A business endpoint exists in the implementation but not in the spec
 */
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import Fastify from "fastify";
import { parse } from "yaml";
import { registerRoutes } from "./server.js";

// Utility routes that are intentionally not in the OpenAPI spec
const EXCLUDED_ROUTES = new Set([
  "GET /health",
  "GET /me",
  "POST /dev/auth", // dev-only auth endpoint, not in spec
  "OPTIONS *", // CORS preflight handler registered by @fastify/cors
]);

/**
 * Convert OpenAPI path param syntax `{param}` to Fastify syntax `:param`.
 */
function openApiPathToFastify(path: string): string {
  return path.replace(/\{([^}]+)\}/g, ":$1");
}

/**
 * Parse the OpenAPI spec and return a set of "METHOD /path" strings.
 */
function getSpecEndpoints(): Set<string> {
  const specPath = resolve(
    import.meta.dirname,
    "../../../packages/contracts/openapi.yaml"
  );
  const specContent = readFileSync(specPath, "utf-8");
  const spec = parse(specContent) as {
    paths: Record<string, Record<string, unknown>>;
  };

  const endpoints = new Set<string>();
  const httpMethods = ["get", "post", "put", "patch", "delete", "options", "head"];

  for (const [path, methods] of Object.entries(spec.paths)) {
    const fastifyPath = openApiPathToFastify(path);
    for (const method of Object.keys(methods)) {
      if (httpMethods.includes(method.toLowerCase())) {
        endpoints.add(`${method.toUpperCase()} ${fastifyPath}`);
      }
    }
  }

  return endpoints;
}

/**
 * Build a Fastify app with route tracking and return a set of "METHOD /path" strings.
 */
async function getImplementedEndpoints(): Promise<Set<string>> {
  const app = Fastify({ logger: false });
  const routes = new Set<string>();

  app.addHook("onRoute", (routeOptions) => {
    const methods = Array.isArray(routeOptions.method)
      ? routeOptions.method
      : [routeOptions.method];
    for (const method of methods) {
      const upper = method.toUpperCase();
      // Fastify auto-generates HEAD routes for every GET; skip them
      if (upper === "HEAD") continue;
      routes.add(`${upper} ${routeOptions.url}`);
    }
  });

  await registerRoutes(app);
  await app.ready();
  await app.close();

  return routes;
}

// ────────────────────────────────────────────────
// Tests
// ────────────────────────────────────────────────

describe("contract-to-implementation drift check", () => {
  let specEndpoints: Set<string>;
  let implEndpoints: Set<string>;

  beforeAll(async () => {
    specEndpoints = getSpecEndpoints();
    implEndpoints = await getImplementedEndpoints();
  });

  it("every spec endpoint is implemented in Fastify", () => {
    const missing: string[] = [];
    for (const endpoint of specEndpoints) {
      if (!implEndpoints.has(endpoint)) {
        missing.push(endpoint);
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `Spec endpoints missing from implementation:\n${missing.map((e) => `  - ${e}`).join("\n")}`
      );
    }
  });

  it("every business endpoint in Fastify is declared in the spec", () => {
    const undeclared: string[] = [];
    for (const endpoint of implEndpoints) {
      if (EXCLUDED_ROUTES.has(endpoint)) continue;
      if (!specEndpoints.has(endpoint)) {
        undeclared.push(endpoint);
      }
    }

    if (undeclared.length > 0) {
      throw new Error(
        `Implementation endpoints missing from spec:\n${undeclared.map((e) => `  - ${e}`).join("\n")}`
      );
    }
  });

  it("spec and implementation endpoint counts match (excluding utility routes)", () => {
    const businessImpl = [...implEndpoints].filter((e) => !EXCLUDED_ROUTES.has(e));
    expect(businessImpl.length).toBe(specEndpoints.size);
  });
});
