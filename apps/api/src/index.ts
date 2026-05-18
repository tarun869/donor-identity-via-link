/**
 * Fastify bootstrap — Donor Identity via Link API server.
 * Starts on PORT (default 4242).
 */

import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { env } from "./env.js";
import { donorsRoutes } from "./routes/donors.js";
import { onboardingRoutes } from "./routes/onboarding.js";
import { rulesRoutes } from "./routes/rules.js";
import { triggersRoutes } from "./routes/triggers.js";
import { decisionsRoutes } from "./routes/decisions.js";
import { approvalsRoutes } from "./routes/approvals.js";
import { paymentLinksRoutes } from "./routes/payment-links.js";
import { webhooksRoutes } from "./routes/webhooks.js";
import { startAllPollers } from "./engines/trigger.js";

const fastify = Fastify({
  logger: {
    level: env.NODE_ENV === "production" ? "warn" : "info",
    transport:
      env.NODE_ENV !== "production"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
  },
  // Required for Stripe webhook signature verification
  bodyLimit: 1_048_576,
});

// Store raw body for webhook signature verification
fastify.addContentTypeParser(
  "application/json",
  { parseAs: "buffer" },
  (req, body, done) => {
    (req as typeof req & { rawBody: Buffer<ArrayBufferLike> }).rawBody = body as Buffer<ArrayBufferLike>;
    try {
      done(null, JSON.parse(body.toString()));
    } catch (err) {
      done(err as Error, undefined);
    }
  }
);

await fastify.register(cors, {
  origin: [env.WEB_URL, "http://localhost:3000", "http://localhost:3001"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true,
});

await fastify.register(helmet, {
  contentSecurityPolicy: false,
});

// Health check
fastify.get("/health", async () => ({
  status: "ok",
  version: "0.1.0",
  timestamp: new Date().toISOString(),
}));

// Register all route modules
await fastify.register(donorsRoutes);
await fastify.register(onboardingRoutes);
await fastify.register(rulesRoutes);
await fastify.register(triggersRoutes);
await fastify.register(decisionsRoutes);
await fastify.register(approvalsRoutes);
await fastify.register(paymentLinksRoutes);
await fastify.register(webhooksRoutes);

// Global error handler
fastify.setErrorHandler(async (error, _req, reply) => {
  fastify.log.error(error);
  const statusCode = error.statusCode ?? 500;
  await reply.code(statusCode).send({
    error: {
      code: error.code ?? "INTERNAL_ERROR",
      message:
        env.NODE_ENV === "production"
          ? "An unexpected error occurred"
          : error.message,
    },
  });
});

// Start server
try {
  const address = await fastify.listen({ port: env.PORT, host: "0.0.0.0" });
  fastify.log.info(`🚀 API server running at ${address}`);
  fastify.log.info(
    `   Anthropic: ${env.ANTHROPIC_API_KEY ? "✓ LLM path" : "⚠ deterministic fallback"}`
  );
  fastify.log.info(
    `   Stripe: ${env.STRIPE_SECRET_KEY.startsWith("sk_test_") ? "✓ TEST MODE" : "⚠ check key"}`
  );

  // Start background pollers after server is ready
  startAllPollers();
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
