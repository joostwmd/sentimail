import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    /** Postgres connection string (gateway shares DB with server for sent_emails logging) */
    DATABASE_URL: z.string().min(1),
    /** Shared secret for gateway Bearer auth — min 16 chars; generate via: openssl rand -base64 32 */
    GATEWAY_SECRET: z.string().min(16),
    /** Vault address for secrets (e.g. http://localhost:8200) */
    VAULT_ADDR: z.url().default("http://localhost:8200"),
    /** Vault token for authentication */
    VAULT_TOKEN: z.string().min(1),
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    GATEWAY_SERVER_PORT: z.coerce.number().default(3002),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
