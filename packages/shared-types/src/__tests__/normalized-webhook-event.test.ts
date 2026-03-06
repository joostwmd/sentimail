import { describe, expect, it } from "vitest";
import {
  isBounceEvent,
  isClickEvent,
  isDeliveryEvent,
  isFailureEvent,
  type EmailBouncedEvent,
  type EmailClickedEvent,
  type EmailDeliveredEvent,
  type EmailFailedEvent,
  type EmailSentEvent,
  type NormalizedWebhookEvent,
} from "../index.js";

const baseEvent = {
  provider: "resend",
  providerEventId: "ev_1",
  timestamp: "2026-01-01T00:00:00Z",
  payload: {},
  raw: null,
} as const;

describe("normalized-webhook-event type guards", () => {
  it("isClickEvent returns true for email.clicked events", () => {
    const event: EmailClickedEvent = {
      ...baseEvent,
      type: "email.clicked",
      clickData: { link: "https://example.com" },
    };
    expect(isClickEvent(event)).toBe(true);
    if (isClickEvent(event)) {
      expect(event.clickData.link).toBe("https://example.com");
    }
  });

  it("isClickEvent returns false for non-click events", () => {
    const event: NormalizedWebhookEvent = {
      ...baseEvent,
      type: "email.sent",
    };
    expect(isClickEvent(event)).toBe(false);
  });

  it("isBounceEvent returns true for email.bounced events", () => {
    const event: EmailBouncedEvent = {
      ...baseEvent,
      type: "email.bounced",
      bounceData: { type: "Permanent" },
    };
    expect(isBounceEvent(event)).toBe(true);
    if (isBounceEvent(event)) {
      expect(event.bounceData.type).toBe("Permanent");
    }
  });

  it("isBounceEvent returns false for non-bounce events", () => {
    const event: NormalizedWebhookEvent = {
      ...baseEvent,
      type: "email.delivered",
    };
    expect(isBounceEvent(event)).toBe(false);
  });

  it("isFailureEvent returns true for email.failed events", () => {
    const event: EmailFailedEvent = {
      ...baseEvent,
      type: "email.failed",
      failureData: { reason: "Invalid recipient" },
    };
    expect(isFailureEvent(event)).toBe(true);
    if (isFailureEvent(event)) {
      expect(event.failureData.reason).toBe("Invalid recipient");
    }
  });

  it("isFailureEvent returns false for non-failure events", () => {
    const event: NormalizedWebhookEvent = {
      ...baseEvent,
      type: "email.sent",
    };
    expect(isFailureEvent(event)).toBe(false);
  });

  it("isDeliveryEvent returns true for email.sent", () => {
    const event: EmailSentEvent = {
      ...baseEvent,
      type: "email.sent",
    };
    expect(isDeliveryEvent(event)).toBe(true);
  });

  it("isDeliveryEvent returns true for email.delivered", () => {
    const event: EmailDeliveredEvent = {
      ...baseEvent,
      type: "email.delivered",
    };
    expect(isDeliveryEvent(event)).toBe(true);
  });

  it("isDeliveryEvent returns false for non-delivery events", () => {
    const event: NormalizedWebhookEvent = {
      ...baseEvent,
      type: "email.bounced",
    };
    expect(isDeliveryEvent(event)).toBe(false);
  });
});

describe("normalized-webhook-event interface validation", () => {
  it("EmailClickedEvent accepts full clickData", () => {
    const event: EmailClickedEvent = {
      ...baseEvent,
      type: "email.clicked",
      clickData: {
        link: "https://example.com",
        ipAddress: "1.2.3.4",
        userAgent: "Mozilla/5.0",
        timestamp: "2026-01-01T12:00:00Z",
      },
    };
    expect(event.clickData.link).toBe("https://example.com");
    expect(event.clickData.ipAddress).toBe("1.2.3.4");
  });

  it("EmailBouncedEvent accepts full bounceData", () => {
    const event: EmailBouncedEvent = {
      ...baseEvent,
      type: "email.bounced",
      bounceData: {
        type: "Temporary",
        subType: "General",
        message: "Mailbox full",
        diagnosticCodes: ["550 5.2.2"],
      },
    };
    expect(event.bounceData.type).toBe("Temporary");
    expect(event.bounceData.diagnosticCodes).toEqual(["550 5.2.2"]);
  });

  it("EmailFailedEvent accepts optional failureData.reason", () => {
    const event: EmailFailedEvent = {
      ...baseEvent,
      type: "email.failed",
      failureData: {},
    };
    expect(event.failureData.reason).toBeUndefined();
  });
});
