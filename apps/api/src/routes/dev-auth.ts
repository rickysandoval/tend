/**
 * DEV-ONLY auth route.
 * Creates (or reuses) a Supabase auth user and returns a JWT.
 * Disabled when NODE_ENV === "production".
 */
import type { FastifyInstance } from "fastify";
import { createClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

const DEV_EMAIL = "dev@tldr.local";
const DEV_PASSWORD = "dev-password-123!";

export async function devAuthRoutes(app: FastifyInstance): Promise<void> {
  if (process.env.NODE_ENV === "production") return;

  app.post("/dev/auth", async (request, reply) => {
    const adminClient = createClient(
      config.supabase.url,
      config.supabase.serviceRoleKey,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Try to find existing dev user
    const { data: listData } = await adminClient.auth.admin.listUsers();
    const existing = listData?.users?.find((u) => u.email === DEV_EMAIL);

    let userId: string;

    if (existing) {
      userId = existing.id;
    } else {
      const { data, error } = await adminClient.auth.admin.createUser({
        email: DEV_EMAIL,
        password: DEV_PASSWORD,
        email_confirm: true,
      });
      if (error || !data?.user) {
        return reply.status(500).send({
          error: { code: "INTERNAL_SERVER_ERROR", message: `Failed to create dev user: ${error?.message}` },
        });
      }
      userId = data.user.id;
    }

    const token = jwt.sign(
      { sub: userId, email: DEV_EMAIL, role: "authenticated" },
      config.supabase.jwtSecret,
      { algorithm: "HS256", expiresIn: "24h" }
    );

    return { token, userId, email: DEV_EMAIL };
  });
}
