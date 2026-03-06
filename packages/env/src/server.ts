import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    CORS_ORIGIN: z.url(),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    MAIL_PROVIDER: z.enum(["resend"]),
    TEST_EMAIL_RECIPIENT: z.email().optional(),
    /** Seed: create org + admin on first run when no org exists */
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(1),
    ORG_NAME: z.string().min(1),
    SYSTEM_FROM_EMAIL: z.email(),
    /** Vault address for secrets (e.g. http://localhost:8200) */
    VAULT_ADDR: z.url().default("http://localhost:8200"),
    /** Vault token for authentication */
    VAULT_TOKEN: z.string().min(1),

    DASHBOARD_SERVER_PORT: z.number().default(3000),
    /** Gateway URL for server→gateway tRPC calls (e.g. http://localhost:3002) */
    GATEWAY_URL: z.url(),
    /** Shared secret for Bearer auth to gateway; min 16 chars */
    GATEWAY_SECRET: z.string().min(16),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
