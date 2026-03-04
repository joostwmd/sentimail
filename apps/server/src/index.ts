import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@sentimail/api/context";
import { appRouter } from "@sentimail/api/routers/index";
import { auth } from "@sentimail/auth";
import { seedOrgAndAdmin } from "./seed";
import { env } from "@sentimail/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { serve } from "@hono/node-server";
import { registerAdapter } from "@sentimail/email-core";
import { resendAdapter } from "@sentimail/providers-resend";


// Register Resend adapter for email-core (auth emails, etc.)
registerAdapter(resendAdapter);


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

async function main() {
  await seedOrgAndAdmin();
  serve(
    {
      fetch: app.fetch,
      port: 3000,
    },
    (info) => {
      console.log(`Server is running on http://localhost:${info.port}`);
    },
  );
}

main();
