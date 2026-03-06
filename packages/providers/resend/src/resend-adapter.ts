import {
  ApiKeyDeleteError,
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "@sentimail/shared-types";
import type {
  EmailBouncedEvent,
  EmailClickedEvent,
  EmailComplainedEvent,
  EmailDelayedEvent,
  EmailDeliveredEvent,
  EmailFailedEvent,
  EmailOpenedEvent,
  EmailPayload,
  EmailSentEvent,
  NormalizedTemplate,
  NormalizedTemplateDetail,
  NormalizedWebhookEvent,
  ProviderAdapter,
  SendResult,
  TemplateVariable,
  UnknownNormalizedEvent,
} from "@sentimail/shared-types";
import { Resend } from "resend";
import type { CreateEmailOptions } from "resend";
import { Webhook } from "svix";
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

  async listTemplates(opts: { apiKey: string }): Promise<NormalizedTemplate[]> {
    const resend = new Resend(opts.apiKey);
    const limit = 100;
    const allTemplates: NormalizedTemplate[] = [];
    let after: string | undefined;

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { data, error } = await resend.templates.list({ limit, after });

      if (error) {
        const err = error as { statusCode?: number; message?: string };
        const statusCode = err.statusCode ?? 0;
        const message = err.message ?? "Unknown Resend error";

        if (statusCode === 401) {
          throw new ProviderAuthError(message);
        }
        if (statusCode === 429) {
          throw new ProviderRateLimitError(message);
        }
        if (statusCode >= 500) {
          throw new ProviderServerError(message);
        }

        // Other 4xx — throw; empty array is for successful empty results only
        throw new Error(message);
      }

      const list = data as {
        data?: Array<{
          id?: string;
          name?: string;
          alias?: string;
          created_at?: string;
        }>;
        has_more?: boolean;
      } | null;

      if (!list?.data) {
        break;
      }

      for (const t of list.data) {
        if (t?.id && t?.name != null && t?.created_at != null) {
          allTemplates.push({
            providerTemplateId: t.id,
            name: String(t.name),
            ...(t.alias != null && { alias: String(t.alias) }),
            createdAt: t.created_at,
          });
        }
      }

      if (!list.has_more || list.data.length === 0) {
        break;
      }

      const lastId = list.data[list.data.length - 1]?.id;
      if (!lastId) break;
      after = lastId;
    }

    return allTemplates;
  },

  async getTemplate(
    id: string,
    opts: { apiKey: string }
  ): Promise<NormalizedTemplateDetail> {
    const resend = new Resend(opts.apiKey);
    const { data, error } = await resend.templates.get(id);

    if (error) {
      const err = error as { statusCode?: number; message?: string };
      const statusCode = err.statusCode ?? 0;
      const message = err.message ?? "Unknown Resend error";

      if (statusCode === 401) {
        throw new ProviderAuthError(message);
      }
      if (statusCode === 429) {
        throw new ProviderRateLimitError(message);
      }
      if (statusCode >= 500) {
        throw new ProviderServerError(message);
      }

      throw new Error(message);
    }

    const t = data as {
      id?: string;
      name?: string;
      alias?: string | null;
      created_at?: string;
      subject?: string | null;
      from?: string | null;
      variables?: Array<{
        key?: string;
        type?: string;
        fallback_value?: string | number | null;
      }>;
    } | null;

    if (!t?.id || !t?.name || !t?.created_at) {
      throw new Error("Resend returned invalid template data");
    }

    const variables: TemplateVariable[] = (t.variables ?? []).map((v) => ({
      key: String(v.key ?? ""),
      type: (v.type === "number" ? "number" : "string") as "string" | "number",
      ...(v.fallback_value != null && { fallbackValue: v.fallback_value }),
    }));

    return {
      providerTemplateId: t.id,
      name: String(t.name),
      ...(t.alias != null && { alias: String(t.alias) }),
      createdAt: t.created_at,
      ...(t.subject != null && { subject: t.subject }),
      ...(t.from != null && { from: t.from }),
      variables,
    };
  },

  async createApiKey(
    name: string,
    permission: "full_access" | "sending_access"
  ): Promise<{ id: string; secret: string }> {
    const parentApiKey = process.env.RESEND_API_KEY;
    if (!parentApiKey) {
      throw new ProviderAuthError(
        "RESEND_API_KEY is required to create API keys"
      );
    }

    const resend = new Resend(parentApiKey);
    const { data, error } = await resend.apiKeys.create({
      name,
      permission,
    });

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

      throw new Error(message);
    }

    if (!data?.id || !data?.token) {
      throw new ProviderServerError(
        "Resend did not return id and token for the new API key"
      );
    }

    return {
      id: data.id,
      secret: data.token,
    };
  },

  async deleteApiKey(keyId: string, opts: { apiKey: string }): Promise<void> {
    const resend = new Resend(opts.apiKey);
    const { error } = await resend.apiKeys.remove(keyId);

    if (error) {
      const message =
        (error as { message?: string }).message ?? "Unknown Resend error";
      throw new ApiKeyDeleteError(message);
    }
  },

  async verifyAndNormalizeWebhook(
    rawBody: string,
    headers: Record<string, string>,
    webhookSecret: string
  ): Promise<NormalizedWebhookEvent> {
    const wh = new Webhook(webhookSecret);
    let payload: ResendWebhookPayload;
    try {
      payload = wh.verify(rawBody, headers) as ResendWebhookPayload;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Webhook signature verification failed";
      throw new WebhookVerificationError(message);
    }
    return mapResendToNormalized(payload, headers);
  },
} satisfies ProviderAdapter;

/** Resend webhook payload structure per https://resend.com/docs/webhooks */
interface ResendWebhookPayload {
  type: string;
  created_at: string;
  data?: {
    email_id?: string;
    from?: string;
    to?: string[];
    subject?: string;
    template_id?: string;
    tags?: Record<string, string>;
    click?: {
      link?: string;
      ipAddress?: string;
      userAgent?: string;
      timestamp?: string;
    };
    bounce?: {
      type?: string;
      subType?: string;
      message?: string;
      diagnosticCodes?: string[];
      diagnostic_codes?: string[];
    };
    failed?: {
      reason?: string;
    };
  };
}

/**
 * Normalizes Resend webhook payloads into discriminated union event types.
 * Uses event-specific methods for type-safe extraction of click, bounce, and failure data.
 */
class ResendEventNormalizer {
  /**
   * Extracts common fields shared across all normalized events.
   */
  private createBaseEvent(
    payload: ResendWebhookPayload,
    headers: Record<string, string>,
    normalizedType: string
  ): {
    type: string;
    provider: string;
    providerEventId: string;
    timestamp: string;
    payload: {
      emailId?: string;
      templateId?: string;
      from?: string;
      to?: string[];
      subject?: string;
      metadata?: Record<string, string>;
    };
    raw: ResendWebhookPayload;
  } {
    const data = payload.data ?? {};
    const providerEventId =
      headers["svix-id"] ??
      headers["svix_id"] ??
      `${data.email_id ?? "unknown"}-${payload.type}-${payload.created_at}`;

    return {
      type: normalizedType,
      provider: "resend",
      providerEventId,
      timestamp: payload.created_at,
      payload: {
        emailId: data.email_id,
        templateId: data.template_id,
        from: data.from,
        to: data.to,
        subject: data.subject,
        metadata: data.tags,
      },
      raw: payload,
    };
  }

  normalizeEmailSent(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailSentEvent {
    return {
      ...this.createBaseEvent(payload, headers, "email.sent"),
      type: "email.sent",
    };
  }

  normalizeEmailDelivered(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailDeliveredEvent {
    return {
      ...this.createBaseEvent(payload, headers, "email.delivered"),
      type: "email.delivered",
    };
  }

  normalizeEmailOpened(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailOpenedEvent {
    return {
      ...this.createBaseEvent(payload, headers, "email.opened"),
      type: "email.opened",
    };
  }

  normalizeEmailComplained(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailComplainedEvent {
    return {
      ...this.createBaseEvent(payload, headers, "email.complained"),
      type: "email.complained",
    };
  }

  /**
   * Maps Resend's email.delivery_delayed to normalized email.delayed.
   */
  normalizeEmailDelayed(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailDelayedEvent {
    return {
      ...this.createBaseEvent(payload, headers, "email.delayed"),
      type: "email.delayed",
    };
  }

  normalizeEmailClicked(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailClickedEvent {
    const base = this.createBaseEvent(payload, headers, "email.clicked");
    const click = payload.data?.click ?? {};
    const link = click.link ?? "";
    return {
      ...base,
      type: "email.clicked",
      clickData: {
        link,
        ...(click.ipAddress != null && { ipAddress: click.ipAddress }),
        ...(click.userAgent != null && { userAgent: click.userAgent }),
        ...(click.timestamp != null && { timestamp: click.timestamp }),
      },
    };
  }

  normalizeEmailBounced(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailBouncedEvent {
    const base = this.createBaseEvent(payload, headers, "email.bounced");
    const bounce = payload.data?.bounce ?? {};
    const type = (bounce.type === "Temporary" ? "Temporary" : "Permanent") as
      | "Permanent"
      | "Temporary";
    const diagnosticCodes =
      bounce.diagnosticCodes ?? bounce.diagnostic_codes ?? undefined;
    return {
      ...base,
      type: "email.bounced",
      bounceData: {
        type,
        ...(bounce.subType != null && { subType: bounce.subType }),
        ...(bounce.message != null && { message: bounce.message }),
        ...(diagnosticCodes != null && { diagnosticCodes }),
      },
    };
  }

  normalizeEmailFailed(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): EmailFailedEvent {
    const base = this.createBaseEvent(payload, headers, "email.failed");
    const failed = payload.data?.failed ?? {};
    return {
      ...base,
      type: "email.failed",
      failureData: {
        ...(failed.reason != null && { reason: failed.reason }),
      },
    };
  }

  /**
   * Returns UnknownNormalizedEvent for unrecognized Resend event types.
   */
  normalizeUnknown(
    payload: ResendWebhookPayload,
    headers: Record<string, string>
  ): UnknownNormalizedEvent {
    const base = this.createBaseEvent(payload, headers, payload.type);
    return {
      ...base,
      type: payload.type,
    };
  }
}

function mapResendToNormalized(
  payload: ResendWebhookPayload,
  headers: Record<string, string>
): NormalizedWebhookEvent {
  const normalizer = new ResendEventNormalizer();

  switch (payload.type) {
    case "email.sent":
      return normalizer.normalizeEmailSent(payload, headers);
    case "email.delivered":
      return normalizer.normalizeEmailDelivered(payload, headers);
    case "email.opened":
      return normalizer.normalizeEmailOpened(payload, headers);
    case "email.complained":
      return normalizer.normalizeEmailComplained(payload, headers);
    case "email.delivery_delayed":
      return normalizer.normalizeEmailDelayed(payload, headers);
    case "email.clicked":
      return normalizer.normalizeEmailClicked(payload, headers);
    case "email.bounced":
      return normalizer.normalizeEmailBounced(payload, headers);
    case "email.failed":
      return normalizer.normalizeEmailFailed(payload, headers);
    default:
      return normalizer.normalizeUnknown(payload, headers);
  }
}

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
