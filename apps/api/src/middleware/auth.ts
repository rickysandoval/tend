import type { FastifyRequest, FastifyReply } from "fastify";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

/** Authenticated user context attached to request after auth middleware. */
export interface AuthUser {
  /** Supabase user ID (sub claim) */
  id: string;
  /** User email if present in token */
  email?: string;
  /** User role from token */
  role?: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

/**
 * Fastify preHandler hook that validates a Supabase JWT from the Authorization header.
 * Rejects with 401 if missing/invalid, attaches `request.user` on success.
 */
export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    reply
      .status(401)
      .send({ error: { code: "UNAUTHORIZED", message: "Missing or invalid Authorization header" } });
    return;
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, config.supabase.jwtSecret, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;

    request.user = {
      id: decoded.sub!,
      email: decoded.email as string | undefined,
      role: decoded.role as string | undefined,
    };
  } catch {
    reply
      .status(401)
      .send({ error: { code: "UNAUTHORIZED", message: "Invalid or expired token" } });
  }
}
