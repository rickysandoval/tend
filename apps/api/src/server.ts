import Fastify from "fastify";
import cors from "@fastify/cors";
import type { FastifyInstance } from "fastify";
import { config } from "./config.js";
import { healthRoutes } from "./routes/health.js";
import { meRoutes } from "./routes/me.js";
import { activityRoutes } from "./routes/activities.js";
import { objectiveRoutes } from "./routes/objectives.js";
import { touchpointRoutes } from "./routes/touchpoints.js";
import { lifeAreaRoutes } from "./routes/life-areas.js";
import { devAuthRoutes } from "./routes/dev-auth.js";
import { calendarRoutes } from "./routes/calendar.js";
import { feedbackRoutes } from "./routes/feedback.js";
import { fitbitRoutes } from "./routes/fitbit.js";

/**
 * Register all plugins and routes on a Fastify instance.
 * Exported separately so drift-check tests can share the same
 * route registration without duplicating it.
 */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await app.register(cors, {
    origin: config.cors.origin,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  });
  await app.register(healthRoutes);
  await app.register(meRoutes);
  await app.register(activityRoutes);
  await app.register(objectiveRoutes);
  await app.register(touchpointRoutes);
  await app.register(lifeAreaRoutes);
  await app.register(devAuthRoutes);
  await app.register(calendarRoutes);
  await app.register(feedbackRoutes);
  await app.register(fitbitRoutes);
}

export async function buildServer() {
  const app = Fastify({
    logger: true,
  });

  await registerRoutes(app);

  return app;
}
