import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "dotenv";

/**
 * Load .env from the app directory (parent of the caller's dir).
 * Call with import.meta.url from a file in your app's src/ to load app/.env.
 * Must be imported and called before any other imports that use env validation.
 *
 * @example
 * // In apps/server/src/load-env.ts (imported first by index.ts):
 * import { loadEnv } from "@sentimail/env/load-env";
 * loadEnv(import.meta.url);
 */
export function loadEnv(importMetaUrl: string): void {
  const __dirname = dirname(fileURLToPath(importMetaUrl));
  config({ path: resolve(__dirname, "..", ".env") });
}
