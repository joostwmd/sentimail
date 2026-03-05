# SENTIMAIL-048 — Log Gateway Sends to sent_emails

## Goal

After every successful gateway send (when `sendEmail` returns `ok: true`), insert a row into `sent_emails` using the `db` from tRPC context. Audit trail for Phase 8 and future UI.

## Background / Context

- Depends on SENTIMAIL-045 (tRPC send procedures, db in context) and SENTIMAIL-047 (sent_emails table)
- ROADMAP Phase 5.7
- Gateway tRPC context already provides `db`; reuse in send procedure

## Tech Stack & Constraints

- Use `ctx.db` from tRPC context
- Insert only on `ok: true`
- `org_id` = null for now
- On insert failure: log and continue; do not fail the send response

## Implementation Plan

### 1. Insert in send procedure

1.1. In `sendMail.resend` (and future provider procedures), after `sendEmail` returns `ok: true`:
   - Insert into `sentEmails` with: provider, provider_message_id, from, to (stringified), subject, template_id, sent_via_gateway=true, is_system=false, raw_provider_response, sent_at, org_id=null

1.2. Wrap insert in try/catch; on error, log to console, still return SendResult to client

### 2. Tests

2.1. Extend `send-mail.test.ts`: mock db insert, verify insert called with correct shape on success, not called on send failure

## Files / Areas to Touch

- `apps/gateway/src/trpc/routers/send-mail.ts`
- `apps/gateway/src/__tests__/send-mail.test.ts`

## Acceptance Criteria

- Successful send inserts `sent_emails` row
- Row has sent_via_gateway=true, is_system=false, org_id=null
- Failed sends do not insert
- Insert failure does not block SendResult response
- All tests pass
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked db

## Boundaries

**✅ Always do:** Insert only on ok: true, use ctx.db

**🚫 Never do:** Log failed sends to sent_emails
