export interface EmailPayload {
  from: string
  to: string[]
  subject?: string
  html?: string
  text?: string
  templateId?: string
  templateData?: Record<string, unknown>
  metadata?: Record<string, string>
  replyTo?: string
  cc?: string[]
  bcc?: string[]
}
