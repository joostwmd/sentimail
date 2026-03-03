import {
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderServerError,
  WebhookVerificationError,
} from "@sentimail/shared-types";
import type {
  EmailPayload,
  NormalizedTemplate,
  NormalizedWebhookEvent,
  ProviderAdapter,
  SendResult,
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
      const path =
        "/templates" +
        buildTemplatesQueryString({ limit, after });
      const { data, error } = await (resend as { get: (path: string) => Promise<{ data: unknown; error: unknown }> }).get(path);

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
    click?: { link?: string };
  };
}

function mapResendToNormalized(
  payload: ResendWebhookPayload,
  headers: Record<string, string>
): NormalizedWebhookEvent {
  const data = payload.data ?? {};
  const providerEventId =
    headers["svix-id"] ??
    headers["svix_id"] ??
    `${data.email_id ?? "unknown"}-${payload.type}-${payload.created_at}`;

  return {
    type: payload.type,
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
      clickedLink: data.click?.link,
    },
    raw: payload,
  };
}

function buildTemplatesQueryString(params: {
  limit: number;
  after?: string;
}): string {
  const search = new URLSearchParams();
  search.set("limit", String(params.limit));
  if (params.after) {
    search.set("after", params.after);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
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
