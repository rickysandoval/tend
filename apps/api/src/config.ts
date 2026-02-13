import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT ?? "3001", 10),
  host: process.env.HOST ?? "0.0.0.0",

  supabase: {
    // NOTE (release hardening): local fallbacks keep dev bootstrap simple.
    // Before a real production release, require explicit env vars in production
    // (especially serviceRoleKey + jwtSecret) and fail fast on missing values.
    url: process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
    anonKey: process.env.SUPABASE_ANON_KEY ?? "",
    serviceRoleKey:
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU",
    jwtSecret:
      process.env.SUPABASE_JWT_SECRET ??
      "super-secret-jwt-token-with-at-least-32-characters-long",
  },

  cors: {
    // NOTE (release hardening): `*` is acceptable for local iteration.
    // Before production release, set CORS_ORIGIN to an explicit allowlist.
    origin: process.env.CORS_ORIGIN ?? "*",
  },

  /**
   * Google OAuth2 configuration for Calendar integration.
   * All fields are optional — calendar features degrade gracefully when unconfigured.
   */
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? "http://localhost:3001/calendar/callback",
  },
  /**
   * Fitbit OAuth2 configuration for workout integration.
   * All fields are optional — Fitbit features degrade gracefully when unconfigured.
   */
  fitbit: {
    clientId: process.env.FITBIT_CLIENT_ID ?? "",
    clientSecret: process.env.FITBIT_CLIENT_SECRET ?? "",
    // Backward compatible single URI (legacy)
    redirectUri: process.env.FITBIT_REDIRECT_URI ?? "tend://fitbit-callback",
    // Preferred dual-platform URIs
    redirectUriNative:
      process.env.FITBIT_REDIRECT_URI_NATIVE ??
      process.env.FITBIT_REDIRECT_URI ??
      "tend://fitbit-callback",
    redirectUriWeb:
      process.env.FITBIT_REDIRECT_URI_WEB ??
      "http://localhost:8081/fitbit-callback",
  },
} as const;

/** Whether Google Calendar integration is configured (credentials present). */
export function isGoogleCalendarConfigured(): boolean {
  return !!(config.google.clientId && config.google.clientSecret);
}

/** Whether Fitbit integration is configured (credentials present). */
export function isFitbitConfigured(): boolean {
  return !!(config.fitbit.clientId && config.fitbit.clientSecret);
}
