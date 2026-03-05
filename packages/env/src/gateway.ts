import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    /** Postgres connection string (gateway shares DB with server for sent_emails logging) */
    DATABASE_URL: z.string().min(1),
    /** Shared secret for gateway Bearer auth — min 16 chars; generate via: openssl rand -base64 32 */
    GATEWAY_SECRET: z.string().min(16),
    /** Resend API key for send-mail procedures */
    RESEND_API_KEY: z.string().min(1),
    /** Webhook secret for Resend — optional fallback for dev without provider_configs */
    RESEND_WEBHOOK_SECRET: z.string().optional(),
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    GATEWAY_SERVER_PORT: z.coerce.number().default(3002),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
