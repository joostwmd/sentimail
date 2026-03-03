import { serve } from "@hono/node-server";
import { Hono } from "hono";

const app = new Hono();

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

const port = 3002;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Gateway is running on http://localhost:${info.port}`);
  },
);
