import { trpcServer } from "@hono/trpc-server";
import { Hono } from "hono";

import { createContext } from "./trpc/context.js";
import { appRouter } from "./trpc/routers/index.js";
import { webhookHandler } from "./routes/webhook.js";

export const app = new Hono();

app.post("/wh/:provider", webhookHandler);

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
