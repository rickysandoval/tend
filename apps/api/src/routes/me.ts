import type { FastifyInstance } from "fastify";
import { requireAuth } from "../middleware/auth.js";

/**
 * Protected route that returns the authenticated user's identity.
 * Useful for verifying auth is working end-to-end.
 */
export async function meRoutes(app: FastifyInstance): Promise<void> {
  app.get("/me", { preHandler: [requireAuth] }, async (request) => {
    return { user: request.user };
  });
}
