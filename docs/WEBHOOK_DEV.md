# Webhook Local Development — Hookdeck + Resend

This guide explains how to validate the webhook flow end-to-end using Hookdeck: tunnel Resend webhooks to the local gateway, send a test email, and verify a row appears in `webhook_events` with the correct normalized shape.

## Prerequisites

- Hookdeck CLI installed (via `hookdeck-cli` in the monorepo)
- Resend account with API key
- Database running (e.g. via `pnpm db:start` or Docker)
- At least one organization in the database (seed or manual)

## 1. Start the gateway

```bash
pnpm dev:gateway
```

The gateway runs on **port 3002** (`GATEWAY_SERVER_PORT`).

## 2. Start the Hookdeck tunnel

In a separate terminal:

```bash
pnpm dev:webhook
```

Or run the Hookdeck CLI directly:

```bash
hookdeck listen 3002 resend --path /wh/resend
```

**Important:** The path must be `/wh/resend` to match the gateway route `POST /wh/:provider`.

When the tunnel starts, Hookdeck outputs a URL like:

```
https://xxx.hookdeck.app
```

Copy this URL — you will paste it into the Resend dashboard.

## 3. Configure Resend webhook

1. Go to [Resend Dashboard](https://resend.com/webhooks) → **Webhooks** → **Add endpoint**
2. Set **Endpoint URL** to the Hookdeck tunnel URL (e.g. `https://xxx.hookdeck.app`)
3. Select events (e.g. `email.sent`, `email.delivered`, `email.bounced`)
4. Save the endpoint
5. Copy the **Signing secret** (format: `whsec_xxxxxxxxxx`) — you will need it for `RESEND_WEBHOOK_SECRET`

## 4. Set RESEND_WEBHOOK_SECRET

Add the signing secret to your gateway environment. In the project root `.env`:

```
RESEND_WEBHOOK_SECRET=whsec_xxxxxxxxxx
```

**Do not commit** the actual secret. The `.env.example` already documents this variable.

Restart the gateway after setting the variable so it picks up the new value.

## 5. Send a test email

Send an email via one of these methods:

- **Resend Dashboard** — Domains → select your domain → Send test email
- **Gateway send-mail** — Use the gateway's tRPC `sendMail` procedure if available

## 6. Verify the webhook flow

1. **Hookdeck:** In the Hookdeck dashboard (or CLI output), confirm the request was received and forwarded
2. **Gateway:** Check that the webhook returned `200 OK` (no `Invalid signature` error)
3. **Database:** Query `webhook_events`:

   ```sql
   SELECT id, provider, event_type, normalized_payload, org_id, received_at
   FROM webhook_events
   ORDER BY received_at DESC
   LIMIT 5;
   ```

### Expected row shape

- `provider` = `resend`
- `event_type` = e.g. `email.sent` or `email.delivered`
- `normalized_payload` contains **normalized** fields (not raw Resend-specific):
  - `emailId` (not `email_id`)
  - `from`, `to`, `subject`
  - `templateId`, `metadata`, `clickedLink` (when applicable)
- `org_id` matches an existing organization

If `normalized_payload` contains Resend-specific keys like `email_id` or raw `data` shapes, the normalization step has not run correctly.

## Troubleshooting

| Issue | Check |
|-------|-------|
| `Invalid signature` 400 | `RESEND_WEBHOOK_SECRET` matches the signing secret from Resend webhook config |
| No row in `webhook_events` | Gateway logs for errors; ensure at least one org exists in DB |
| Webhook never reaches gateway | Hookdeck path is `/wh/resend`; gateway is running on 3002 |
| Hookdeck tunnel URL changed | Copy the new URL from `pnpm dev:webhook` output and update Resend endpoint URL |

## Reference

- Gateway route: `POST /wh/:provider` (for Resend: `/wh/resend`)
- Hookdeck command: `hookdeck listen 3002 resend --path /wh/resend`
- Env var: `RESEND_WEBHOOK_SECRET` (optional in schema; required for Resend webhook verification)
