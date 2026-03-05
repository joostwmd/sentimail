import { loadEnv } from "@sentimail/env/load-env";
loadEnv(import.meta.url);

import { serve } from "@hono/node-server";

import { env } from "@sentimail/env/gateway";

import { app } from "./app.js";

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
