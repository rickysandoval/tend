import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT ?? "3001", 10),
  host: process.env.HOST ?? "0.0.0.0",

  supabase: {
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
} as const;

/** Whether Google Calendar integration is configured (credentials present). */
export function isGoogleCalendarConfigured(): boolean {
  return !!(config.google.clientId && config.google.clientSecret);
}
