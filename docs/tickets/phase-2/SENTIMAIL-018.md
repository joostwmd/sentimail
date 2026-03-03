# SENTIMAIL-018 — Implement verifyAndNormalizeWebhook() on resendAdapter

## Goal

Implement the `verifyAndNormalizeWebhook()` method on the Resend adapter. Use the `svix` library to verify the webhook signature, then map Resend's webhook event fields to `NormalizedWebhookEvent`. Throw `WebhookVerificationError` when the signature is invalid.

## Background / Context

- **Depends on:** SENTIMAIL-015, SENTIMAIL-016, SENTIMAIL-017 (adapter scaffold and send)
- ROADMAP.md Phase 2.4 specifies: use svix to verify signature, map Resend fields → NormalizedWebhookEvent, throw WebhookVerificationError on bad signature
- Resend uses Svix for webhook signing; the `svix` package provides the `Webhook` class for verification
- Raw body must be passed as string—never parse before verification (prevents signature bypass)
- See [packages/shared-types/src/normalized-webhook-event.ts](packages/shared-types/src/normalized-webhook-event.ts) for NormalizedWebhookEvent
- See [packages/shared-types/src/errors.ts](packages/shared-types/src/errors.ts) for WebhookVerificationError

## Tech Stack & Constraints

- TypeScript
- `svix` package: `Webhook` class with `verify(payload, headers)` — verify raw body and signature headers
- Map Resend event types (e.g. `email.sent`, `email.delivered`, `email.bounced`) to NormalizedWebhookEvent.type
- Store full raw event in `raw` field; extract `providerEventId`, `timestamp`, and payload fields for normalized shape

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- svix — Webhook class, `verify()` method, expected headers (e.g. `svix-id`, `svix-signature`, `svix-timestamp`)
- Resend — webhook event payload structure, event types, field names

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `verifyAndNormalizeWebhook()` to `packages/providers/resend/src/resend-adapter.ts`:
   - Signature: `verifyAndNormalizeWebhook(rawBody: string, headers: Record<string, string>, webhookSecret: string): Promise<NormalizedWebhookEvent>`
   - Instantiate `new Webhook(webhookSecret)` (or equivalent svix API)
   - Call `webhook.verify(rawBody, headers)` — on failure, throw `WebhookVerificationError`
   - Parse the verified payload (JSON)
   - Map Resend event fields to NormalizedWebhookEvent:
     - `type`: Resend event type (e.g. `email.sent`)
     - `provider`: `"resend"`
     - `providerEventId`: from Resend payload
     - `timestamp`: from Resend payload
     - `payload`: { emailId, templateId, from, to, subject, metadata, clickedLink }
     - `raw`: the full verified payload object

2. Import `WebhookVerificationError` from `@sentimail/shared-types`

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — add verifyAndNormalizeWebhook method

## Acceptance Criteria

- `resendAdapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret)` with valid signature returns `NormalizedWebhookEvent` with correct provider, type, providerEventId, timestamp, payload, raw
- Invalid or missing signature → throws `WebhookVerificationError`
- Tampered payload → throws `WebhookVerificationError`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Contract tests in SENTIMAIL-024 cover valid and invalid signature cases. This ticket delivers the implementation only.

## Boundaries

**✅ Always do without asking:**

- Use WebhookVerificationError from shared-types
- Pass raw body as string; never parse before verification
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the method signature
- Parsing rawBody before svix verification

**🚫 Never do:**

- Skip verification or parse body before verifying
- Import from email-core
