import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

/**
 * Minimal env for DB connection. Used by @sentimail/db.
 * Consuming apps (server, gateway) must load their .env before importing db.
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
