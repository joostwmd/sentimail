# SENTIMAIL-049 — Dashboard: Send Test Email via Gateway

## Goal

Replace ROADMAP 5.8 dev script with a dashboard page for sending test emails through the gateway. User selects provider from a dropdown (using `SUPPORTED_PROVIDER_OPTIONS`), fills form, and server uses selected provider to construct `SentimailClient` and call the gateway. Full round-trip: web → server (tRPC) → gateway (tRPC) → Resend.

## Background / Context

- Depends on SENTIMAIL-045 (gateway tRPC send procedures)
- Replaces scripts/send-via-gateway.ts
- Server acts as client to gateway; uses `GATEWAY_URL`, `GATEWAY_SECRET`
- Provider selection uses upgraded `SupportedProvider` with value + display (e.g. resend → "Resend") for dropdown

## Tech Stack & Constraints

- TanStack Router: `/org/send-email`
- tRPC: `gateway.sendTestEmail` protected procedure
- Server: `SentimailClient` with user-selected `provider` (from `SUPPORTED_PROVIDER_OPTIONS`)
- shadcn Select for provider dropdown
- Input, Label, Button, Card for form
- `MAIL_PROVIDER` from server env used as default/fallback if needed

## Implementation Plan

### 1. SupportedProvider upgrade (shared-types)

1.1. Update `packages/shared-types/src/supported-provider.ts`:
   - Keep `SupportedProvider` type (string literal union)
   - Add `SupportedProviderOption`: `{ value: SupportedProvider; label: string }`
   - Add `SUPPORTED_PROVIDER_OPTIONS`: `[{ value: "resend", label: "Resend" }, ...]`
   - Export from shared-types index

1.2. Re-export from `@sentimail/client` for consumer convenience

### 2. Server env and tRPC

2.1. Update `packages/env/src/server.ts`: add `GATEWAY_URL`, `GATEWAY_SECRET`

2.2. Create gateway router in `packages/api/src/routers/gateway.ts`:
   - `sendTestEmail`: protected procedure
   - Input: `{ provider: SupportedProvider, from, to, subject?, html?, text? }` — provider is user-selected from dropdown
   - Create `SentimailClient({ gatewayUrl: env.GATEWAY_URL, secret: env.GATEWAY_SECRET, provider })`
   - Call `client.send(payload)` — client will hit gateway tRPC `sendMail.{provider}` procedure
   - Return `SendResult`
   - Mount in app router

2.3. Add `@sentimail/client` to packages/api if not present

### 3. Client: fetch-based tRPC HTTP calls (no @trpc/client)

3.1. Keep `@sentimail/client` as a plain fetch-based client — do NOT add `@trpc/client` to the published npm package. This avoids:
   - Exposing full gateway API surface (client only knows send endpoints)
   - Extra dependency for external business apps
   - Type coupling to gateway router

3.2. Update `SentimailClient.send()` to call gateway tRPC via standard HTTP:
   - URL: `{gatewayUrl}/trpc/sendMail.{provider}` (e.g. `/trpc/sendMail.resend`)
   - Method: POST
   - Headers: `Authorization: Bearer {secret}`, `Content-Type: application/json`
   - Body: `JSON.stringify(payload)` — direct procedure input (tRPC mutation format)
   - Parse response as `SendResult`; on non-2xx, map to `SendResult` with `ok: false`

3.3. Verify gateway tRPC adapter accepts this request shape (standard tRPC HTTP mutation format)

### 4. Dashboard page

4.1. Create `apps/web/src/routes/org/send-email.tsx`:
   - Form: provider Select (shadcn) populated from `SUPPORTED_PROVIDER_OPTIONS`
   - from, to, subject, body (textarea)
   - Submit calls `trpc.gateway.sendTestEmail.mutate({ provider, from, to, subject, html })`
   - Success toast with providerMessageId; error toast on failure
   - Use shadcn Card, Input, Label, Button, Select

4.2. Add nav link in header: "Send test email" → `/org/send-email`

### 5. Documentation

5.1. Add `GATEWAY_URL`, `GATEWAY_SECRET` to `.env.example` for server

## Files / Areas to Touch

- `packages/shared-types/src/supported-provider.ts` — SUPPORTED_PROVIDER_OPTIONS
- `packages/shared-types/src/index.ts` — export
- `packages/env/src/server.ts` — GATEWAY_URL, GATEWAY_SECRET
- `packages/api/src/routers/gateway.ts` — new
- `packages/api/src/routers/index.ts` — mount gateway
- `packages/sentimail-client/src/index.ts` — update send() to call gateway tRPC URL format
- `apps/web/src/routes/org/send-email.tsx` — new
- `apps/web/src/components/header.tsx` — nav link
- `.env.example` — GATEWAY_URL, GATEWAY_SECRET

## Acceptance Criteria

- `SUPPORTED_PROVIDER_OPTIONS` with value + label for dropdown
- Dashboard page has provider Select (Resend, etc.)
- Submitting sends via gateway with selected provider
- Server constructs SentimailClient with user-selected provider
- Full round-trip works
- `pnpm build` succeeds from root

## Testing Scope

- Manual E2E: select provider, send, verify delivery
- Optional: unit test for tRPC procedure with mocked SentimailClient

## Boundaries

**✅ Always do:**

- Use SUPPORTED_PROVIDER_OPTIONS for dropdown
- Keep GATEWAY_SECRET on server only
- shadcn components
- Fetch-based SentimailClient (no @trpc/client)

**⚠️ Ask before:** New dependencies

**🚫 Never do:**

- Add @trpc/client to @sentimail/client (would expose full gateway API)
- Pass GATEWAY_SECRET to client
- Full rich editor; keep form simple
