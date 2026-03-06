import { db } from "@sentimail/db";
import { organization } from "@sentimail/db/schema/auth";
import { providerConfig } from "@sentimail/db/schema/provider-configs";
import { sendEmail } from "@sentimail/providers";
import { env } from "@sentimail/env/server";
import { secretStore } from "@sentimail/vault";
import { and, eq } from "drizzle-orm";

/** Provider used for system/auth emails. TODO: make configurable via env var. */
const SYSTEM_PROVIDER = "resend";

/**
 * Sends a system email via @sentimail/providers using API key from Vault (provider_configs).
 * When not configured: logs a warning and returns false (graceful degradation).
 * Caller should log the link to console for manual use (n8n-style fallback).
 *
 * @returns true if email was sent, false if skipped (no config)
 */
export async function sendSystemEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const from = env.SYSTEM_FROM_EMAIL;
  if (!from) {
    console.warn(
      "[system-email] SYSTEM_FROM_EMAIL not set — cannot send. Set SYSTEM_FROM_EMAIL for auth emails."
    );
    return false;
  }

  const [org] = await db
    .select({ id: organization.id })
    .from(organization)
    .limit(1);

  if (!org) {
    console.warn(
      "[system-email] No organization in DB — cannot resolve provider config. Configure provider_configs with apiKeyRef for system emails."
    );
    return false;
  }

  const [config] = await db
    .select({ apiKeyRef: providerConfig.apiKeyRef, defaultFrom: providerConfig.defaultFrom })
    .from(providerConfig)
    .where(
      and(
        eq(providerConfig.orgId, org.id),
        eq(providerConfig.provider, SYSTEM_PROVIDER),
        eq(providerConfig.isActive, true),
      ),
    )
    .limit(1);

  if (!config?.apiKeyRef) {
    console.warn(
      "[system-email] Provider not configured for system emails — skipping send. Add provider_configs row with apiKeyRef for org, or use the link printed to console."
    );
    return false;
  }

  let apiKey: string;
  try {
    apiKey = await secretStore.get(config.apiKeyRef);
  } catch (err) {
    console.error("[system-email] Failed to read API key from Vault:", err);
    return false;
  }

  const fromAddress = config.defaultFrom ?? from;

  await sendEmail({
    provider: SYSTEM_PROVIDER,
    payload: {
      from: fromAddress,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    },
    apiKey,
  });
  return true;
}
