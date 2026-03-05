import type {
  EmailPayload,
  SendResult,
  SupportedProvider,
} from "@sentimail/shared-types";

export type { EmailPayload, SendResult, SupportedProvider } from "@sentimail/shared-types";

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
   * POSTs to {gatewayUrl}/send-mail/{provider} with Authorization: Bearer {secret}.
   */
  async send(payload: EmailPayload): Promise<SendResult> {
    const url = `${this.gatewayUrl}/send-mail/${this.provider}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.secret}`,
      },
      body: JSON.stringify(payload),
    });

    let body: SendResult | { error?: string };
    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      body = (await response.json()) as SendResult | { error?: string };
    } else {
      body = {
        ok: false,
        error: await response.text().catch(() => "Unknown error"),
        statusCode: response.status,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: "error" in body ? body.error : "Request failed",
        statusCode: response.status,
      };
    }

    return body as SendResult;
  }
}
