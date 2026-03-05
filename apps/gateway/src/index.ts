import { type EmailPayload } from "@sentimail/client";
import { sendEmail, verifyWebhook } from "@sentimail/providers";
import { serve } from "@hono/node-server";
import { Hono } from "hono";

const app = new Hono();

// Placeholder for Phase 5: gateway will expose POST /send-mail/:provider
void sendEmail;
void verifyWebhook;
void (undefined as EmailPayload | undefined);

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
