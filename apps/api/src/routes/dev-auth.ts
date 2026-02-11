/**
 * DEV-ONLY auth route.
 * Returns a deterministic local JWT for the seeded dev user.
 * Disabled when NODE_ENV === "production".
 */
import type { FastifyInstance } from "fastify";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

const DEV_EMAIL = "dev@tldr.local";
const DEV_USER_ID = "11111111-1111-4111-8111-111111111111";

export async function devAuthRoutes(app: FastifyInstance): Promise<void> {
  if (process.env.NODE_ENV === "production") return;

  app.post("/dev/auth", async () => {
    const token = jwt.sign(
      { sub: DEV_USER_ID, email: DEV_EMAIL, role: "authenticated" },
      config.supabase.jwtSecret,
      { algorithm: "HS256", expiresIn: "24h" }
    );

    return { token, userId: DEV_USER_ID, email: DEV_EMAIL };
  });
}
