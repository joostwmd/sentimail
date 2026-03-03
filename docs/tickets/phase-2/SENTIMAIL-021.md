# SENTIMAIL-021 — Implement deleteApiKey() on resendAdapter

## Goal

Implement the `deleteApiKey()` method on the Resend adapter. Call the Resend API Keys API to delete a key by ID. Throw `ApiKeyDeleteError` when the operation fails.

## Background / Context

- **Depends on:** SENTIMAIL-015 through SENTIMAIL-020
- ROADMAP.md Phase 2.7 specifies: call resend.apiKeys.delete(), throw ApiKeyDeleteError on failure
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts): `deleteApiKey?(keyId, opts: { apiKey }): Promise<void>`
- See [packages/shared-types/src/errors.ts](packages/shared-types/src/errors.ts) for ApiKeyDeleteError

## Tech Stack & Constraints

- TypeScript
- Resend SDK: `resend.apiKeys.delete(keyId)` or equivalent
- Uses `opts.apiKey` for authentication (the caller's API key with permission to delete keys)
- On failure (404, 403, 5xx, etc.) → throw `ApiKeyDeleteError` with message
- On success → return `void` (resolve Promise)

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- Resend — API Keys delete endpoint, parameters (keyId), authentication, error responses

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `deleteApiKey()` to `packages/providers/resend/src/resend-adapter.ts`:
   - Signature: `deleteApiKey(keyId: string, opts: { apiKey: string }): Promise<void>`
   - Use opts.apiKey to authenticate the request
   - Call Resend API Keys delete (keyId)
   - On success: return (resolve)
   - On failure: throw `new ApiKeyDeleteError(message)` with meaningful message from Resend error

2. Import `ApiKeyDeleteError` from `@sentimail/shared-types`

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — add deleteApiKey method

## Acceptance Criteria

- `resendAdapter.deleteApiKey(keyId, { apiKey })` resolves when Resend successfully deletes the key
- Resend API error (e.g. 404, 403, 5xx) → throws `ApiKeyDeleteError` with error message
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Contract tests in SENTIMAIL-024 cover deleteApiKey success and failure. This ticket delivers the implementation only.

## Boundaries

**✅ Always do without asking:**

- Use ApiKeyDeleteError from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the method signature
- Catching and rewrapping with different error type

**🚫 Never do:**

- Swallow ApiKeyDeleteError
- Import from email-core
