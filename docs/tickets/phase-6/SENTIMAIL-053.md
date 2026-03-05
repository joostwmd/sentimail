# SENTIMAIL-053 — Hookdeck Dev Integration Validation

## Goal

Validate the webhook flow end-to-end using Hookdeck: tunnel Resend webhooks to local gateway, send a test email, and verify a row appears in `webhook_events` with the correct normalized shape. Manual/dev validation — no automated E2E test.

## Background / Context

- Depends on SENTIMAIL-050, SENTIMAIL-051, SENTIMAIL-052 (all implemented)
- ROADMAP Phase 6.5
- Hookdeck provides a tunnel URL for local dev; Resend sends webhooks to that URL, Hookdeck forwards to `localhost:3002`
- Existing script: `pnpm dev:webhook` — currently uses `--path /webhooks/resend`; update to match gateway route `/wh/resend`

## Tech Stack & Constraints

- Hookdeck CLI (`hookdeck listen`)
- Resend dashboard: configure webhook URL to Hookdeck tunnel
- Gateway runs on port 3002 (GATEWAY_SERVER_PORT)
- Verification requires valid `RESEND_WEBHOOK_SECRET` — get from Resend dashboard webhook config

## Implementation Plan

### 1. Update Hookdeck dev script

1.1. In root `package.json`, update `dev:webhook` script:
   - Change path from `/webhooks/resend` to `/wh/resend` to match gateway route `POST /wh/:provider`
   - Command: `hookdeck listen 3002 resend --path /wh/resend`
   - Or document the correct path in LOCAL_DEV or ticket

### 2. Documentation

2.1. Add or update `docs/LOCAL_DEV.md` (or create `docs/WEBHOOK_DEV.md`) with steps:
   - Start gateway: `pnpm dev:gateway`
   - Start Hookdeck tunnel: `pnpm dev:webhook` (or `hookdeck listen 3002 resend --path /wh/resend`)
   - Copy Hookdeck tunnel URL (e.g. `https://xxx.hookdeck.app`)
   - In Resend dashboard: Webhooks → Add endpoint → URL = Hookdeck tunnel URL, select events (e.g. email.sent, email.delivered)
   - Set `RESEND_WEBHOOK_SECRET` in gateway `.env` from Resend webhook signing secret
   - Send test email via dashboard or gateway
   - Verify: `webhook_events` table has new row with correct `normalized_payload`, `event_type`, `provider`, `org_id`

### 3. Acceptance validation (manual)

3.1. Run full flow and confirm:
   - Resend webhook reaches gateway (Hookdeck forwards)
   - Signature verification passes
   - Row inserted with correct shape
   - `normalized_payload` contains normalized fields (emailId, type, etc.) — no raw Resend-specific shape

## Files / Areas to Touch

- `package.json` — update dev:webhook path to /wh/resend
- `docs/LOCAL_DEV.md` or `docs/WEBHOOK_DEV.md` — add webhook dev setup instructions

## Acceptance Criteria

- `dev:webhook` script forwards to `/wh/resend` (matches gateway route)
- Documentation exists for: start gateway, start Hookdeck, configure Resend webhook URL, set RESEND_WEBHOOK_SECRET
- Manual run: send test email → row in webhook_events with correct normalized shape
- No automated E2E test required — human validates

## Testing Scope

- Manual validation only
- Human runs through steps, verifies DB row

## Boundaries

**✅ Always do:**
- Document the exact path for Hookdeck (/wh/resend)
- Include RESEND_WEBHOOK_SECRET setup

**🚫 Never do:**
- Add Playwright or automated E2E for webhook (per ticket guide — agents cannot reliably write E2E)
- Commit RESEND_WEBHOOK_SECRET value
