import type { FastifyRequest, FastifyReply } from "fastify";
import jwt from "jsonwebtoken";
import jwksRsa from "jwks-rsa";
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

// --- JWKS client for ES256 token verification ---
// Newer Supabase projects sign JWTs with ES256 (asymmetric).
// We fetch the public key from Supabase's JWKS endpoint to verify.

const jwksClient = jwksRsa({
  jwksUri: `${config.supabase.url}/auth/v1/.well-known/jwks.json`,
  cache: true,
  cacheMaxEntries: 5,
  cacheMaxAge: 600_000, // 10 minutes
});

/**
 * Get the signing key for a JWT. Supports both:
 * - ES256 (asymmetric) — fetches public key from JWKS endpoint
 * - HS256 (symmetric)  — uses the configured JWT secret
 */
function getVerificationKey(
  header: jwt.JwtHeader,
  callback: (err: Error | null, key?: string) => void
): void {
  if (header.alg === "HS256") {
    // Legacy Supabase projects use symmetric HS256
    callback(null, config.supabase.jwtSecret);
    return;
  }

  // ES256 — fetch public key from JWKS
  if (!header.kid) {
    callback(new Error("JWT missing kid header"));
    return;
  }

  jwksClient.getSigningKey(header.kid, (err, key) => {
    if (err || !key) {
      callback(err ?? new Error("Signing key not found"));
      return;
    }
    callback(null, key.getPublicKey());
  });
}

/**
 * Fastify preHandler hook that validates a Supabase JWT from the Authorization header.
 * Supports both HS256 (legacy) and ES256 (newer Supabase projects).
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
    const decoded = await new Promise<jwt.JwtPayload>((resolve, reject) => {
      jwt.verify(
        token,
        getVerificationKey,
        { algorithms: ["ES256", "HS256"] },
        (err, payload) => {
          if (err) reject(err);
          else resolve(payload as jwt.JwtPayload);
        }
      );
    });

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
