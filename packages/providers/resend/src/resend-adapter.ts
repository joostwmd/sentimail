import {
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
} from "@sentimail/shared-types";
import type {
  EmailPayload,
  ProviderAdapter,
  SendResult,
} from "@sentimail/shared-types";
import { Resend } from "resend";
import type { CreateEmailOptions } from "resend";
import { resendCapabilities } from "./capabilities.js";

/**
 * Resend API returns { data, error, headers } — it does not throw.
 * We map error.statusCode to typed errors per ROADMAP:
 * - 401 → ProviderAuthError
 * - 429 → ProviderRateLimitError
 * - 5xx → ProviderServerError
 * - Other 4xx → return { ok: false, error: message }
 */
export const resendAdapter = {
  id: "resend",
  capabilities: resendCapabilities,

  async send(
    payload: EmailPayload,
    opts: { apiKey: string }
  ): Promise<SendResult> {
    const resend = new Resend(opts.apiKey);

    const resendPayload = buildResendPayload(payload);
    const { data, error } = await resend.emails.send(resendPayload);

    if (error) {
      const statusCode = (error as { statusCode?: number }).statusCode ?? 0;
      const message =
        (error as { message?: string }).message ?? "Unknown Resend error";

      if (statusCode === 401) {
        throw new ProviderAuthError(message);
      }
      if (statusCode === 429) {
        throw new ProviderRateLimitError(message);
      }
      if (statusCode >= 500) {
        throw new ProviderServerError(message);
      }

      // Other 4xx (400, 403, 404, 409, 422, 451, etc.) → return ok: false
      return {
        ok: false,
        error: message,
        statusCode,
      };
    }

    // Success: data.id is the provider message ID
    const providerMessageId =
      typeof data?.id === "string" ? data.id : undefined;

    return {
      ok: true,
      providerMessageId,
    };
  },

  // Stub for ProviderAdapter — verifyAndNormalizeWebhook implemented in separate ticket
  async verifyAndNormalizeWebhook(
    _rawBody: string,
    _headers: Record<string, string>,
    _webhookSecret: string
  ) {
    throw new Error("verifyAndNormalizeWebhook not yet implemented");
  },
} satisfies ProviderAdapter;

function buildResendPayload(payload: EmailPayload): CreateEmailOptions {
  const to = payload.to.length === 1 ? payload.to[0]! : payload.to;

  if (payload.templateId) {
    // Resend API supports template (id + variables); SDK types may omit it
    const resendPayload = {
      from: payload.from,
      to,
      subject: payload.subject ?? "",
      replyTo: payload.replyTo,
      cc: payload.cc?.length ? payload.cc : undefined,
      bcc: payload.bcc?.length ? payload.bcc : undefined,
      template: {
        id: payload.templateId,
        variables: (payload.templateData as Record<string, unknown>) ?? {},
      },
    };
    return resendPayload as unknown as CreateEmailOptions;
  }

  // Non-template: RequireAtLeastOne<{html,text,react}> — always include text (or html)
  const base: CreateEmailOptions = {
    from: payload.from,
    to,
    subject: payload.subject ?? "",
    text: payload.text ?? payload.html ?? "",
    ...(payload.html !== undefined && { html: payload.html }),
  };
  if (payload.replyTo !== undefined) base.replyTo = payload.replyTo;
  if (payload.cc !== undefined && payload.cc.length > 0) base.cc = payload.cc;
  if (payload.bcc !== undefined && payload.bcc.length > 0) base.bcc = payload.bcc;
  return base;
}
