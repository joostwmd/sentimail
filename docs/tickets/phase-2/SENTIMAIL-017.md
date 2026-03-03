# SENTIMAIL-017 — Implement send() on resendAdapter

## Goal

Implement the `send()` method on the Resend adapter. Map `EmailPayload` to the Resend API request shape, call the Resend SDK, map the response to `SendResult`, and map error responses to the typed error classes (`ProviderAuthError`, `ProviderRateLimitError`, `ProviderServerError`).

## Background / Context

- **Depends on:** SENTIMAIL-015, SENTIMAIL-016 (scaffold and capabilities)
- ROADMAP.md Phase 2.3 specifies: map EmailPayload → Resend request, map response → SendResult, map error codes to typed errors
- See [packages/shared-types/src/email-payload.ts](packages/shared-types/src/email-payload.ts) for EmailPayload
- See [packages/shared-types/src/send-result.ts](packages/shared-types/src/send-result.ts) for SendResult
- See [packages/shared-types/src/errors.ts](packages/shared-types/src/errors.ts) for ProviderAuthError, ProviderRateLimitError, ProviderServerError

## Tech Stack & Constraints

- TypeScript
- Resend SDK: `new Resend(apiKey).emails.send(...)`
- Map: 401 → `ProviderAuthError`, 429 → `ProviderRateLimitError`, 5xx → `ProviderServerError`
- Return `SendResult` with `ok: true` and `providerMessageId` on success; `ok: false` and `error` on client errors (4xx other than 401/429) — do not throw for expected client errors that Resend returns as non-ok responses, unless they are auth/rate-limit

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- Resend SDK — `emails.send()` method signature, request parameters (from, to, subject, html, text, etc.), response shape
- Resend SDK — how errors are thrown or returned (HTTP status codes, error object shape)

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `packages/providers/resend/src/resend-adapter.ts` (or `adapter.ts`) with a `resendAdapter` object implementing `ProviderAdapter`:
   - `id: "resend"`
   - `capabilities: resendCapabilities` (from capabilities.ts)
   - `send(payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>`

2. In `send()`:
   - Map EmailPayload fields to Resend request: `from`, `to` (first recipient or array), `subject`, `html`, `text`, `replyTo`, `cc`, `bcc`, `templateId`, template data if present
   - Instantiate `new Resend(opts.apiKey)` and call `emails.send()`
   - On success: return `{ ok: true, providerMessageId: response.id }` (or equivalent from Resend response)
   - On error: inspect status code (or error object). If 401 → throw `ProviderAuthError`. If 429 → throw `ProviderRateLimitError`. If 5xx → throw `ProviderServerError`. For other 4xx, return `{ ok: false, error: message }` or throw as appropriate per Resend SDK behavior

3. Import typed errors from `@sentimail/shared-types`

4. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — new file (or `adapter.ts`)
- `packages/providers/resend/src/capabilities.ts` — ensure it exists (from SENTIMAIL-016)

## Acceptance Criteria

- `resendAdapter.send(payload, { apiKey })` with valid payload returns `SendResult` with `ok: true` and `providerMessageId` when Resend succeeds
- Resend API 401 response → throws `ProviderAuthError`
- Resend API 429 response → throws `ProviderRateLimitError`
- Resend API 5xx response → throws `ProviderServerError`
- EmailPayload fields `from`, `to`, `subject`, `html`, `text`, `replyTo`, `cc`, `bcc` are correctly mapped to Resend request
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests are written in SENTIMAIL-024 (contract tests with msw). This ticket delivers the implementation only.

## Boundaries

**✅ Always do without asking:**

- Use typed errors from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding error mappings not in ROADMAP (401, 429, 5xx)
- Changing the ProviderAdapter.send signature

**🚫 Never do:**

- Import from email-core
- Expose Resend-specific types in the public adapter interface
