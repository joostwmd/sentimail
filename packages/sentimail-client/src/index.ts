import type {
  EmailPayload,
  SendResult,
  SupportedProvider,
} from "@sentimail/shared-types";

export type {
  EmailPayload,
  SendResult,
  SupportedProvider,
  SupportedProviderOption,
} from "@sentimail/shared-types";
export { SUPPORTED_PROVIDER_OPTIONS } from "@sentimail/shared-types";

export interface SentimailClientOptions {
  /** Base URL of the Sentimail gateway (e.g. https://sentimail.mycompany.com) */
  gatewayUrl: string;
  /** Shared secret for authentication with the gateway */
  secret: string;
  /** The email provider to use (e.g. "resend") */
  provider: SupportedProvider;
}

export class SentimailClient {
  private readonly gatewayUrl: string;
  private readonly secret: string;
  private readonly provider: SupportedProvider;

  constructor(options: SentimailClientOptions) {
    if (!options.gatewayUrl?.trim()) {
      throw new Error("SentimailClient: gatewayUrl is required");
    }
    if (!options.secret?.trim()) {
      throw new Error("SentimailClient: secret is required");
    }
    if (!options.provider?.trim()) {
      throw new Error("SentimailClient: provider is required");
    }
    this.gatewayUrl = options.gatewayUrl.replace(/\/$/, "");
    this.secret = options.secret;
    this.provider = options.provider;
  }

  /**
   * Sends an email via the Sentimail gateway.
   * POSTs to {gatewayUrl}/trpc/sendMail.{provider} with Authorization: Bearer {secret}.
   * Uses tRPC HTTP mutation format (input as POST body).
   */
  async send(payload: EmailPayload): Promise<SendResult> {
    const procedurePath = `sendMail.${this.provider}`;
    const url = `${this.gatewayUrl}/trpc/${procedurePath}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.secret}`,
      },
      body: JSON.stringify(payload),
    });

    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");

    if (!response.ok) {
      let error = "Request failed";
      if (isJson) {
        const parsed = (await response.json()) as { error?: { json?: { message?: string } }; error?: string };
        error = parsed?.error?.json?.message ?? (typeof parsed?.error === "string" ? parsed.error : error);
      } else {
        error = await response.text().catch(() => error);
      }
      return {
        ok: false,
        error,
        statusCode: response.status,
      };
    }

    if (!isJson) {
      return {
        ok: false,
        error: await response.text().catch(() => "Invalid response"),
        statusCode: response.status,
      };
    }

    const body = (await response.json()) as
      | { result?: { data?: SendResult } }
      | SendResult;

    // tRPC wraps result as { result: { data: T } }; unwrap or use direct SendResult
    if (body && typeof body === "object" && "result" in body && body.result && "data" in body.result) {
      return body.result.data as SendResult;
    }
    return body as SendResult;
  }
}
