import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

/**
 * Minimal env for DB and Vault. Used by @sentimail/db and @sentimail/vault.
 * Consuming apps (server, gateway) must load their .env before importing.
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    /** Vault address for secrets (e.g. http://localhost:8200) */
    VAULT_ADDR: z.url().default("http://localhost:8200"),
    /** Vault token for authentication */
    VAULT_TOKEN: z.string().min(1),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
