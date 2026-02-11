import type { FastifyReply } from "fastify";
import type { PostgrestError } from "@supabase/supabase-js";

/** Constructs an error response body matching the OpenAPI ErrorResponse schema. */
export function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

export function notFound(resource = "Resource") {
  return errorBody("NOT_FOUND", `${resource} not found.`);
}

export function badRequest(message: string) {
  return errorBody("BAD_REQUEST", message);
}

export function unauthorized(message: string) {
  return errorBody("UNAUTHORIZED", message);
}

/**
 * Maps common Postgres/Supabase error codes to HTTP error responses.
 * Returns true if the error was handled, false if it was unexpected.
 */
export function handleDbError(error: PostgrestError, reply: FastifyReply): void {
  switch (error.code) {
    case "23503": // foreign key violation
      reply.status(400).send(badRequest("Referenced resource does not exist."));
      break;
    case "23514": // check constraint violation
      reply.status(400).send(badRequest("Validation constraint failed."));
      break;
    case "P0001": // custom raise (triggers)
      reply.status(400).send(badRequest(error.message));
      break;
    default:
      reply.status(500).send(errorBody("INTERNAL_ERROR", "An unexpected error occurred."));
  }
}
