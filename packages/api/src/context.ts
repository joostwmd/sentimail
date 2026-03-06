import type { SecretStore } from "@sentimail/vault";
import type { Context as HonoContext } from "hono";

import { auth } from "@sentimail/auth";
import { db, type Db } from "@sentimail/db";
import { secretStore } from "@sentimail/vault";

export type CreateContextOptions = {
  context: HonoContext;
};

/** Portable context shape; db typed as unknown to avoid pulling @types/pg into declarations. */
export type Context = {
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
  db: Db;
  secretStore: SecretStore;
};

export async function createContext({
  context,
}: CreateContextOptions): Promise<Context> {
  const session = await auth.api.getSession({
    headers: context.req.raw.headers,
  });
  return {
    session,
    db,
    secretStore,
  };
}
