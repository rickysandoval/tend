import { createClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { buildServer } from "./server.js";
import type { FastifyInstance } from "fastify";

const adminClient = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** JWT token factory for a given Supabase user. */
export function makeToken(userId: string, email = "test@test.local"): string {
  return jwt.sign(
    { sub: userId, email, role: "authenticated" },
    config.supabase.jwtSecret,
    { algorithm: "HS256", expiresIn: "1h" }
  );
}

/** Provision a fresh Supabase auth user for testing. Returns { userId, token, email }. */
export async function createTestUser(): Promise<{
  userId: string;
  token: string;
  email: string;
}> {
  const email = `test-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`;
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password: "test-password-123!",
    email_confirm: true,
  });

  if (error || !data?.user) {
    throw new Error(`Failed to create test user: ${error?.message ?? "unknown"}`);
  }

  const userId = data.user.id;
  const token = makeToken(userId, email);

  return { userId, token, email };
}

/** Delete a test user (cascades related data). */
export async function deleteTestUser(userId: string): Promise<void> {
  await adminClient.auth.admin.deleteUser(userId);
}

/** Build a Fastify app instance and provision a test user. */
export async function createTestContext(): Promise<{
  app: FastifyInstance;
  userId: string;
  token: string;
  email: string;
  authHeader: { authorization: string };
}> {
  const app = await buildServer();
  const { userId, token, email } = await createTestUser();
  const authHeader = { authorization: `Bearer ${token}` };
  return { app, userId, token, email, authHeader };
}

/** Tear down test user and Fastify app. */
export async function destroyTestContext(ctx: {
  app: FastifyInstance;
  userId: string;
}): Promise<void> {
  await deleteTestUser(ctx.userId);
  await ctx.app.close();
}
