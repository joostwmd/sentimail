# SENTIMAIL-020 — Implement createApiKey() on resendAdapter

## Goal

Implement the `createApiKey()` method on the Resend adapter. Call the Resend API Keys API to create a new key with the given name and permission, and return `{ id: string; secret: string }`.

## Background / Context

- **Depends on:** SENTIMAIL-015 through SENTIMAIL-019
- ROADMAP.md Phase 2.6 specifies: call resend.apiKeys.create(), return { id, secret }
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts): `createApiKey?(name, permission): Promise<{ id: string; secret: string }>`
- Permission is `'full_access' | 'sending_access'`
- The secret is only returned once at creation—caller must store it securely (e.g. in Vault)

## Tech Stack & Constraints

- TypeScript
- Resend SDK: `resend.apiKeys.create(name, permission)` or equivalent
- Return `{ id: string; secret: string }` — id is the provider's key ID, secret is the raw API key value

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- Resend — API Keys API, create endpoint, parameters (name, permission), response shape (id, key/secret)

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `createApiKey()` to `packages/providers/resend/src/resend-adapter.ts`:
   - Signature: `createApiKey(name: string, permission: 'full_access' | 'sending_access'): Promise<{ id: string; secret: string }>`
   - Call Resend API Keys create endpoint (via SDK)
   - Map response to `{ id, secret }` — id from provider response, secret from the one-time key value
   - Note: createApiKey on ProviderAdapter does not receive apiKey in opts—Resend may require an existing API key to create new ones; if so, the adapter may need to be configured with a parent key at instantiation. Check Resend docs for how key creation is authenticated.

2. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — add createApiKey method

## Acceptance Criteria

- `resendAdapter.createApiKey(name, permission)` returns `{ id: string; secret: string }` when Resend succeeds
- `id` is the provider's key identifier
- `secret` is the raw API key value (one-time return)
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Contract tests in SENTIMAIL-024 cover createApiKey happy path. This ticket delivers the implementation only.

## Boundaries

**✅ Always do without asking:**

- Match ProviderAdapter interface signature
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the method signature (ProviderAdapter defines no apiKey param for createApiKey)
- Adding Resend-specific options

**🚫 Never do:**

- Log or store the secret
- Import from email-core
