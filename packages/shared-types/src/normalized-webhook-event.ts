/**
 * Common payload shape shared across all normalized webhook events.
 * @public
 */
export interface NormalizedWebhookPayload {
  emailId?: string;
  templateId?: string;
  from?: string;
  to?: string[];
  subject?: string;
  metadata?: Record<string, string>;
  /** @deprecated Use clickData.link on EmailClickedEvent instead */
  clickedLink?: string;
}

/**
 * Base interface containing common fields across all normalized webhook events.
 * All event-specific interfaces extend this.
 * @public
 */
export interface BaseNormalizedEvent {
  /** Discriminant: event type literal */
  type: string;
  provider: string;
  providerEventId: string;
  timestamp: string;
  payload: NormalizedWebhookPayload;
  raw: unknown;
}

/**
 * Email sent event. Fired when the provider accepts the email for delivery.
 * @public
 */
export interface EmailSentEvent extends BaseNormalizedEvent {
  type: "email.sent";
}

/**
 * Email delivered event. Fired when the email is successfully delivered.
 * @public
 */
export interface EmailDeliveredEvent extends BaseNormalizedEvent {
  type: "email.delivered";
}

/**
 * Email opened event. Fired when the recipient opens the email (if tracking enabled).
 * @public
 */
export interface EmailOpenedEvent extends BaseNormalizedEvent {
  type: "email.opened";
}

/**
 * Email complained event. Fired when the recipient marks the email as spam.
 * @public
 */
export interface EmailComplainedEvent extends BaseNormalizedEvent {
  type: "email.complained";
}

/**
 * Email delayed event. Fired when delivery is temporarily delayed.
 * @public
 */
export interface EmailDelayedEvent extends BaseNormalizedEvent {
  type: "email.delayed";
}

/**
 * Click data for email click events.
 * @public
 */
export interface ClickData {
  link: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: string;
}

/**
 * Email clicked event. Fired when the recipient clicks a link (if tracking enabled).
 * @public
 */
export interface EmailClickedEvent extends BaseNormalizedEvent {
  type: "email.clicked";
  clickData: ClickData;
}

/**
 * Bounce type: Permanent (hard bounce) or Temporary (soft bounce).
 * @public
 */
export type BounceType = "Permanent" | "Temporary";

/**
 * Bounce data for email bounce events.
 * @public
 */
export interface BounceData {
  type: BounceType;
  subType?: string;
  message?: string;
  diagnosticCodes?: string[];
}

/**
 * Email bounced event. Fired when the email bounces (permanent or temporary).
 * @public
 */
export interface EmailBouncedEvent extends BaseNormalizedEvent {
  type: "email.bounced";
  bounceData: BounceData;
}

/**
 * Failure data for email failure events.
 * @public
 */
export interface FailureData {
  reason?: string;
}

/**
 * Email failed event. Fired when the email fails to send.
 * @public
 */
export interface EmailFailedEvent extends BaseNormalizedEvent {
  type: "email.failed";
  failureData: FailureData;
}

/**
 * Unknown or custom event type. Used for extensibility when the event type
 * is not one of the known literals.
 * @public
 */
export interface UnknownNormalizedEvent extends BaseNormalizedEvent {
  type: string;
}

/**
 * Discriminated union of all normalized webhook event types.
 * Use the `type` field to narrow the union for type-safe processing.
 *
 * @example
 * ```ts
 * function handleEvent(event: NormalizedWebhookEvent) {
 *   if (isClickEvent(event)) {
 *     console.log(event.clickData.link);
 *   } else if (isBounceEvent(event)) {
 *     console.log(event.bounceData.type);
 *   }
 * }
 * ```
 * @public
 */
export type NormalizedWebhookEvent =
  | EmailSentEvent
  | EmailDeliveredEvent
  | EmailOpenedEvent
  | EmailComplainedEvent
  | EmailDelayedEvent
  | EmailClickedEvent
  | EmailBouncedEvent
  | EmailFailedEvent
  | UnknownNormalizedEvent;

/**
 * Type guard for email click events.
 * @param event - The normalized webhook event to check
 * @returns True if the event is an EmailClickedEvent
 * @public
 */
export function isClickEvent(
  event: NormalizedWebhookEvent
): event is EmailClickedEvent {
  return event.type === "email.clicked";
}

/**
 * Type guard for email bounce events.
 * @param event - The normalized webhook event to check
 * @returns True if the event is an EmailBouncedEvent
 * @public
 */
export function isBounceEvent(
  event: NormalizedWebhookEvent
): event is EmailBouncedEvent {
  return event.type === "email.bounced";
}

/**
 * Type guard for email failure events.
 * @param event - The normalized webhook event to check
 * @returns True if the event is an EmailFailedEvent
 * @public
 */
export function isFailureEvent(
  event: NormalizedWebhookEvent
): event is EmailFailedEvent {
  return event.type === "email.failed";
}

/**
 * Type guard for email delivery events (delivered, sent).
 * @param event - The normalized webhook event to check
 * @returns True if the event is EmailDeliveredEvent or EmailSentEvent
 * @public
 */
export function isDeliveryEvent(
  event: NormalizedWebhookEvent
): event is EmailDeliveredEvent | EmailSentEvent {
  return event.type === "email.delivered" || event.type === "email.sent";
}
