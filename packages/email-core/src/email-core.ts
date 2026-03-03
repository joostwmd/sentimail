import {
  type EmailPayload,
  type SendResult,
  CapabilityNotSupported,
} from "@sentimail/shared-types";

import { getAdapter } from "./registry.js";

export const emailCore = {
  async sendEmail(
    _orgId: string,
    payload: EmailPayload,
    opts: { apiKey: string },
  ): Promise<SendResult> {
    const adapter = getAdapter();

    // Capability check: HTML send
    if (payload.html && !adapter.capabilities.supportsHtmlSend) {
      throw new CapabilityNotSupported(
        "Provider does not support HTML send",
      );
    }

    // Capability check: template send
    if (
      (payload.templateId || payload.templateData) &&
      !adapter.capabilities.supportsTemplateSend
    ) {
      throw new CapabilityNotSupported(
        "Provider does not support template send",
      );
    }

    return adapter.send(payload, { apiKey: opts.apiKey });
  },
};
