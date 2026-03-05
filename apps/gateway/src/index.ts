import { loadEnv } from "@sentimail/env/load-env";
loadEnv(import.meta.url);


import { trpcServer } from "@hono/trpc-server";
import { serve } from "@hono/node-server";
import { Hono } from "hono";

import { env } from "@sentimail/env/gateway";

import { createContext } from "./trpc/context.js";
import { appRouter } from "./trpc/routers/index.js";

const app = new Hono();

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext: (_opts, context) => createContext({ context }),
  }),
);

const port = env.GATEWAY_SERVER_PORT;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Gateway is running on http://localhost:${info.port}`);
  },
);
