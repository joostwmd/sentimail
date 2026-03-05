import { db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { webhookEvents } from "@sentimail/db/schema/webhook-events";
import { env } from "@sentimail/env/gateway";
import {
  CapabilityNotSupported,
  verifyWebhook,
  WebhookVerificationError,
} from "@sentimail/providers";
import type { Context } from "hono";

function parseRawPayload(rawBody: string): Record<string, unknown> {
  try {
    return JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return { _raw: rawBody };
  }
}

export async function webhookHandler(c: Context) {
  const provider = c.req.param("provider");
  const rawBody = await c.req.text();

  const headersRecord: Record<string, string> = {};
  for (const [key, value] of c.req.raw.headers.entries()) {
    headersRecord[key.toLowerCase()] = value;
  }

  const svixSignature = headersRecord["svix-signature"];
  const svixId = headersRecord["svix-id"];
  const svixTimestamp = headersRecord["svix-timestamp"];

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

  if (!svixSignature || !svixId || !svixTimestamp) {
    return c.json(
      {
        error: "Invalid signature",
        debug: "Missing svix-signature, svix-id, or svix-timestamp headers. Ensure the tunnel (e.g. Hookdeck) forwards all request headers.",
      },
      400
    );
  }

  try {
    const event = await verifyWebhook({
      provider,
      rawBody,
      headers: headersRecord,
      webhookSecret,
    });

    try {
      const rawPayload = parseRawPayload(rawBody);
      const rawHeaders = Object.fromEntries(c.req.raw.headers.entries());
      const orgId = orgs[0]!.id;

      await db.insert(webhookEvents).values({
        orgId,
        provider: event.provider,
        eventType: event.type,
        providerEventId: event.providerEventId ?? null,
        normalizedPayload: event.payload,
        analysisResult: null,
        rawPayload,
        rawHeaders,
        receivedAt: new Date(),
      });
    } catch (err) {
      console.error("[webhook] Failed to persist webhook event:", err);
      // Do not fail webhook response per SENTIMAIL-052
    }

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
