# SENTIMAIL-043 — Client SDK: Authentication, Provider Typing, and Send

## Goal

Flesh out `@sentimail/client` from its placeholder state into a functional HTTP client that authenticates with the gateway and sends email payloads. Focus on initial setup: authentication mechanism, typed provider parameter, and the send request.

## Background / Context

- Depends on SENTIMAIL-042 (ADR: client-gateway architecture)
- ROADMAP Phase 5: Gateway + Client SDK
- The client package is published to npm and used by external business applications
- Users install it in their production server and configure it with `gatewayUrl`, `secret`, and `provider`
- The gateway exposes `POST /send-mail/:provider` — the client must authenticate and send `EmailPayload` as JSON

## Tech Stack & Constraints

- Authentication: `Authorization: Bearer <secret>` header (standard HTTP auth pattern)
- Provider typing: `SupportedProvider` type in `@sentimail/shared-types` (single source of truth)
- Data structures: use `EmailPayload` and `SendResult` from shared-types
- No gateway implementation in this ticket — client can be tested with mocked `fetch`

## Implementation Plan

### 1. SupportedProvider type in shared-types

1.1. Create `packages/shared-types/src/supported-provider.ts`:
   - Export `SupportedProvider` as a string literal union: `"resend"` (extensible for future providers)
   - Keeps provider typing in one place; both client and providers package import it

1.2. Export from `packages/shared-types/src/index.ts`

### 2. SentimailClient class rewrite

2.1. Replace `SentimailClientOptions` in `packages/sentimail-client/src/index.ts`:
   - `gatewayUrl: string` — required, base URL of the sentimail gateway (e.g. `https://sentimail.mycompany.com`)
   - `secret: string` — required, shared secret for authentication
   - `provider: SupportedProvider` — required, the email provider to use (e.g. `"resend"`)

2.2. Constructor:
   - Validate all three fields are present (non-empty strings)
   - Throw or reject if any missing
   - Store config for use in `send()`

2.3. Implement `send(payload: EmailPayload): Promise<SendResult>`:
   - Construct URL: `{gatewayUrl}/send-mail/{provider}`
   - Request: `POST`, `Content-Type: application/json`
   - Header: `Authorization: Bearer {secret}`
   - Body: JSON.stringify(payload)
   - On 2xx: parse response as `SendResult`, return
   - On non-2xx: parse response body if JSON, map to `SendResult` with `ok: false`, `error`, `statusCode`; otherwise throw
   - On network error: throw

2.4. Re-export `SupportedProvider` from client index for consumer convenience

### 3. Tests

3.1. Update `packages/sentimail-client/src/__tests__/smoke.test.ts`:
   - Constructor with required options (`gatewayUrl`, `secret`, `provider`)
   - Constructor throws or rejects when options missing/invalid
   - `SupportedProvider` type is importable

3.2. Create `packages/sentimail-client/src/__tests__/send.test.ts`:
   - Mock `fetch` (vitest or manual)
   - Successful send: 200 → returns `SendResult` with `ok: true`
   - Auth failure: 401 → returns `SendResult` with `ok: false` or throws
   - Rate limit: 429 → returns `SendResult` with `ok: false`
   - Server error: 502 → returns or throws appropriately
   - Network error: fetch throws → propagates
   - Payload structure: verify `EmailPayload` is sent as JSON body

## Files / Areas to Touch

- `packages/shared-types/src/supported-provider.ts` — new
- `packages/shared-types/src/index.ts` — add SupportedProvider export
- `packages/sentimail-client/src/index.ts` — rewrite SentimailClient
- `packages/sentimail-client/src/__tests__/smoke.test.ts` — update
- `packages/sentimail-client/src/__tests__/send.test.ts` — new

## Acceptance Criteria

- `SupportedProvider` type exists in shared-types and is exported
- `SentimailClient` constructor accepts `{ gatewayUrl, secret, provider }` and validates them
- `send(payload)` POSTs to `{gatewayUrl}/send-mail/{provider}` with `Authorization: Bearer {secret}` and JSON body
- All tests pass (`pnpm test`)
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked `fetch` — no real HTTP
- Smoke test for constructor and type exports

## Boundaries

**✅ Always do without asking:**

- Use shared-types for `EmailPayload`, `SendResult`, `SupportedProvider`
- Bearer token auth only

**⚠️ Ask before doing:**

- Adding new dependencies (e.g. fetch polyfill for Node < 18)
- Changing the auth mechanism

**🚫 Never do:**

- Implement gateway endpoint (separate ticket)
- Add Vault or key management
- Add non-send methods (listTemplates, etc.)
