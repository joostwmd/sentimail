# SENTIMAIL-052 — Persist Verified Webhook Events to webhook_events

## Goal

After signature verification succeeds in the webhook route, insert the `NormalizedWebhookEvent` into the `webhook_events` table. Use `org_id` from the organization lookup (SENTIMAIL-051). Never store provider-specific shape in `normalized_payload` — only the normalized payload from `verifyWebhook()`.

## Background / Context

- Depends on SENTIMAIL-050 (webhook_events table), SENTIMAIL-051 (webhook route with verification)
- ROADMAP Phase 6.4
- `verifyWebhook()` returns `NormalizedWebhookEvent` with `type`, `provider`, `providerEventId`, `timestamp`, `payload`, `raw`
- Map to columns: org_id (from lookup), provider, event_type, provider_event_id, normalized_payload (payload), analysis_result (null), raw_payload (JSON.parse(rawBody)), raw_headers (from request), received_at

## Tech Stack & Constraints

- Insert only after `verifyWebhook()` succeeds
- `normalized_payload` = `event.payload` (already normalized by adapter)
- `raw_payload` = `JSON.parse(rawBody)` stored as jsonb — may throw if body not JSON; catch and store raw body as string in jsonb if needed, or document that providers send JSON
- `raw_headers` = headers object as jsonb
- On insert failure: log and still return 200 (do not fail webhook response — same pattern as sent_emails in send-mail.ts)

## Implementation Plan

### 1. Insert after verification

1.1. In the webhook route handler, after `verifyWebhook()` returns successfully:
   - Parse raw body: `rawPayload = JSON.parse(rawBody)` (try/catch — if fail, store `{ _raw: rawBody }` or similar)
   - Build headers object for storage: `rawHeaders = Object.fromEntries([...c.req.raw.headers])` or equivalent
   - Insert into `webhook_events`: org_id, provider, event_type (from event.type), provider_event_id (from event.providerEventId), normalized_payload (event.payload), analysis_result (null), raw_payload, raw_headers, received_at (new Date())

1.2. Wrap insert in try/catch; on error, log to console, still return 200 — do not fail the webhook response (providers may retry on 5xx)

### 2. Tests

2.1. Extend `webhook.test.ts`: mock db.insert, verify insert called with correct shape on verification success, not called on verification failure

## Files / Areas to Touch

- `apps/gateway/src/routes/webhook.ts` (or wherever webhook handler lives)
- `apps/gateway/src/__tests__/webhook.test.ts`

## Acceptance Criteria

- Successful verification triggers insert into webhook_events
- Row has correct org_id (from org lookup), provider, event_type, provider_event_id, normalized_payload, raw_payload, raw_headers, received_at
- normalized_payload contains only NormalizedWebhookEvent.payload shape (no provider-specific fields)
- analysis_result is null
- Insert failure does not block 200 response
- Failed verification does not insert
- All tests pass
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked db.insert

## Boundaries

**✅ Always do:**
- Insert only on verification success
- Use org_id from SENTIMAIL-051 lookup
- Log insert failures, return 200

**🚫 Never do:**
- Store provider-specific fields in normalized_payload
- Fail webhook response on insert error
- Insert before verification
