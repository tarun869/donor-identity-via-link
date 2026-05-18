/**
 * Typed environment variable loader.
 * Validates and surfaces all required/optional env vars at startup.
 */

import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().default("file:./dev.db"),
  STRIPE_SECRET_KEY: z.string().default("sk_test_placeholder"),
  STRIPE_WEBHOOK_SECRET: z.string().default("whsec_placeholder"),
  ANTHROPIC_API_KEY: z.string().optional(),
  PORT: z.coerce.number().default(4242),
  WEB_URL: z.string().default("http://localhost:3000"),
  FEMA_POLL_INTERVAL_MINUTES: z.coerce.number().default(360),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

const result = EnvSchema.safeParse(process.env);

if (!result.success) {
  console.error("❌ Invalid environment variables:", result.error.format());
  process.exit(1);
}

export const env = result.data;
