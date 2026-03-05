# SENTIMAIL-051 — POST /wh/:provider Webhook Route with Verification

## Goal

Implement a raw Hono route `POST /wh/:provider` in the gateway that receives webhook payloads from providers, reads the raw body as text, looks up the webhook secret, verifies the signature via `verifyWebhook()` from `@sentimail/providers`, and returns 200 on success or 400 on invalid signature or missing config.

## Background / Context

- Depends on SENTIMAIL-050 (webhook_events table exists for future insert)
- ROADMAP Phase 6.1, 6.2
- Webhooks are NOT tRPC — external providers (Resend, etc.) POST raw HTTP; we need raw body for HMAC verification before any JSON.parse
- Org resolution: query `organization` table via Drizzle, take first row (single-tenant). No org → 400.
- Follow route structure from [apps/gateway/src/index.ts](apps/gateway/src/index.ts)
- `verifyWebhook()` and `WebhookVerificationError` exist in providers package

## Tech Stack & Constraints

- Hono raw route (not tRPC)
- `c.req.text()` for raw body — never parse before verification
- Extract provider from URL param `:provider`
- Return 400 (not 500) on invalid signature to avoid provider retries
- No auth middleware on this route — providers authenticate via signature

## Research Step

Before implementing, use Context7 to fetch docs for:
- Hono — reading raw request body as text, dynamic route params
- How to pass all request headers as Record<string, string> for verifyWebhook

## Implementation Plan

### 1. Gateway env

1.1. Update `packages/env/src/gateway.ts`: add `RESEND_WEBHOOK_SECRET` (optional string) — fallback when no provider_configs row has webhook_secret_ref

### 2. Webhook route handler

2.1. Create `apps/gateway/src/routes/webhook.ts` (or inline in index.ts):
   - Route: `POST /wh/:provider` — use Hono path param
   - Read `rawBody = await c.req.text()` — never JSON.parse before verification
   - Build `headers`: Record<string, string> from `c.req.raw.headers` (lowercase keys per HTTP spec)
   - Extract `provider` from `c.req.param("provider")`

2.2. Look up org:
   - `db.select({ id: organization.id }).from(organization).limit(1)`
   - If no row → return `c.json({ error: "No organization configured" }, 400)`

2.3. Look up webhook secret:
   - Query `provider_configs` WHERE `provider = :provider` AND `is_active = true` LIMIT 1
   - If row exists and `webhook_secret_ref` set: `secret = process.env[webhook_secret_ref] ?? null`
   - If no secret from config: fallback to `env.RESEND_WEBHOOK_SECRET` (when provider is resend)
   - If no secret → return `c.json({ error: "Webhook not configured" }, 400)`

2.4. Call `verifyWebhook({ provider, rawBody, headers, webhookSecret })` from `@sentimail/providers`
   - Catch `WebhookVerificationError` → return `c.json({ error: "Invalid signature" }, 400)`
   - Catch `CapabilityNotSupported` → return `c.json({ error: "Provider does not support webhooks" }, 400)`
   - On success: return `c.json({ ok: true }, 200)` — no insert in this ticket (SENTIMAIL-052)

2.5. Mount route in `apps/gateway/src/index.ts`: `app.post("/wh/:provider", webhookHandler)` or similar

### 3. Tests

3.1. Create `apps/gateway/src/__tests__/webhook.test.ts`:
   - Mock `verifyWebhook`, `db`, env
   - Valid signature → 200
   - Invalid signature (WebhookVerificationError) → 400
   - No org in DB → 400
   - No webhook secret → 400
   - Raw body passed to verifyWebhook unchanged (no parse before call)

### 4. Documentation

4.1. Add `RESEND_WEBHOOK_SECRET` to `.env.example` for gateway (optional, for dev without provider_configs)

## Files / Areas to Touch

- `packages/env/src/gateway.ts` — RESEND_WEBHOOK_SECRET (optional)
- `apps/gateway/src/index.ts` — mount POST /wh/:provider
- `apps/gateway/src/routes/webhook.ts` — new (or webhook handler in dedicated file)
- `apps/gateway/src/__tests__/webhook.test.ts` — new
- `.env.example` — RESEND_WEBHOOK_SECRET

## Acceptance Criteria

- `POST /wh/:provider` accepts raw body, extracts provider from URL
- Raw body passed to `verifyWebhook` as text — never parsed before verification
- Valid signature → 200 with `{ ok: true }`
- Invalid signature → 400 with `{ error: "Invalid signature" }`
- No org or no secret → 400 before verification
- All tests pass
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked verifyWebhook and db
- Verify raw body and headers passed correctly

## Boundaries

**✅ Always do:**
- Read raw body via c.req.text()
- Return 400 on verification failure (not 500)
- Query organization table for org_id (single-tenant)

**⚠️ Ask before doing:**
- Adding providers beyond resend for secret fallback

**🚫 Never do:**
- Parse JSON before verifyWebhook
- Insert into webhook_events (SENTIMAIL-052)
- Use auth middleware on webhook route
