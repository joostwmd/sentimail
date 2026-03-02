export interface NormalizedWebhookEvent {
  type:
    | "email.sent"
    | "email.delivered"
    | "email.bounced"
    | "email.complained"
    | "email.opened"
    | "email.clicked"
    | string
  provider: string
  providerEventId: string
  timestamp: string
  payload: {
    emailId?: string
    templateId?: string
    from?: string
    to?: string[]
    subject?: string
    metadata?: Record<string, string>
    clickedLink?: string
  }
  raw: unknown
}
