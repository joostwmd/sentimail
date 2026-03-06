import type { SecretStore } from "@sentimail/vault";
import type { Context as HonoContext } from "hono";

import { db } from "@sentimail/db";
import { secretStore } from "@sentimail/vault";

export type CreateContextOptions = {
  context: HonoContext;
};

/** Portable context shape; db typed as unknown to avoid pulling @types/pg into declarations. */
export type GatewayContext = {
  db: unknown;
  headers: { get: (name: string) => string | null };
  secretStore: SecretStore;
};

export async function createContext({
  context,
}: CreateContextOptions): Promise<GatewayContext> {
  const rawHeaders = context.req.raw.headers;
  const headers: { get: (name: string) => string | null } = {
    get: (name) => rawHeaders.get(name) ?? null,
  };
  return {
    db,
    headers,
    secretStore,
  };
}
