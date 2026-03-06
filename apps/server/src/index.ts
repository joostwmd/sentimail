import "./load-env.js";

import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@sentimail/api/context";
import { appRouter } from "@sentimail/api/routers/index";
import { auth } from "@sentimail/auth";
import { seedOrgAndAdmin } from "./seed";
import { setupBullBoard } from "./bull-board.js";
import { env } from "@sentimail/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { serve } from "@hono/node-server";

const app = new Hono();

app.use(logger());
app.use(
  "/*",
  cors({
    origin: env.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext: (_opts, context) => {
      return createContext({ context });
    },
  }),
);

app.get("/", (c) => {
  return c.text("OK");
});

if (env.BULL_BOARD_ENABLED) {
  app.use("/admin/*", async (c, next) => {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    return next();
  });
  const { router } = setupBullBoard();
  app.route("/admin/queues", router);
}

async function main() {
  await seedOrgAndAdmin();
  serve(
    {
      fetch: app.fetch,
      port: Number(env.DASHBOARD_SERVER_PORT),
    },
    (info) => {
      console.log(`Server is running on http://localhost:${info.port}`);
    },
  );
}

main();
