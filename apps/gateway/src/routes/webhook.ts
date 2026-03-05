import { db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { env } from "@sentimail/env/gateway";
import {
  CapabilityNotSupported,
  verifyWebhook,
  WebhookVerificationError,
} from "@sentimail/providers";
import type { Context } from "hono";

export async function webhookHandler(c: Context) {
  const provider = c.req.param("provider");
  const rawBody = await c.req.text();

  const headersRecord: Record<string, string> = {};
  for (const [key, value] of c.req.raw.headers.entries()) {
    headersRecord[key.toLowerCase()] = value;
  }

  const orgs = await db
    .select({ id: organization.id })
    .from(organization)
    .limit(1);

  if (orgs.length === 0) {
    return c.json({ error: "No organization configured" }, 400);
  }

  let webhookSecret: string | null = null;
  if (provider === "resend") {
    webhookSecret = env.RESEND_WEBHOOK_SECRET ?? null;
  }

  if (!webhookSecret) {
    return c.json({ error: "Webhook not configured" }, 400);
  }

  try {
    await verifyWebhook({
      provider,
      rawBody,
      headers: headersRecord,
      webhookSecret,
    });
    return c.json({ ok: true }, 200);
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      return c.json({ error: "Invalid signature" }, 400);
    }
    if (err instanceof CapabilityNotSupported) {
      return c.json({ error: "Provider does not support webhooks" }, 400);
    }
    throw err;
  }
}
