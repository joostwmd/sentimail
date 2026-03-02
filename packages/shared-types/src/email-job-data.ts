import type { EmailPayload } from "./email-payload.js";

export interface EmailJobData {
  orgId: string
  provider: string
  dedupeKey: string
  requestId: string
  payload: EmailPayload
}
