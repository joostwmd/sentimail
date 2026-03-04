export type { EmailPayload, SendResult } from "@sentimail/shared-types";

/**
 * Placeholder options for SentimailClient. Full options will be defined in Phase 7.
 */
export interface SentimailClientOptions {
  /** API key for authentication (placeholder) */
  apiKey?: string;
}

/**
 * Sentimail email client. Full send() implementation in Phase 7.
 */
export class SentimailClient {
  constructor(_options?: SentimailClientOptions) {
    // Placeholder: options will be used for configuration in Phase 7
  }
}
