import { sendEmail } from "@sentimail/providers";
import { env } from "@sentimail/env/server";

/** Provider used for system/auth emails. TODO: make configurable via env var. */
const SYSTEM_PROVIDER = "resend";

/**
 * Sends a system email via @sentimail/providers using SYSTEM_EMAIL_API_KEY.
 * When the key is not set: logs a warning and returns without sending.
 * Caller should log the link to console for manual use (n8n-style fallback).
 *
 * @returns true if email was sent, false if skipped (no key)
 */
export async function sendSystemEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const apiKey = env.SYSTEM_EMAIL_API_KEY;
  const from = env.SYSTEM_FROM_EMAIL;

  if (!apiKey) {
    console.warn(
      "[system-email] SYSTEM_EMAIL_API_KEY not set — skipping send. Configure it to deliver auth emails, or use the link printed to console."
    );
    return false;
  }

  if (!from) {
    console.warn(
      "[system-email] SYSTEM_FROM_EMAIL not set — cannot send. Set both SYSTEM_EMAIL_API_KEY and SYSTEM_FROM_EMAIL for auth emails."
    );
    return false;
  }

  await sendEmail({
    provider: SYSTEM_PROVIDER,
    payload: {
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    },
    apiKey,
  });
  return true;
}
