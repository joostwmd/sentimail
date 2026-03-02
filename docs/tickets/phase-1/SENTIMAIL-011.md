# SENTIMAIL-011 — Implement emailCore.verifyAndNormalizeWebhook()

## Goal

Implement `emailCore.verifyAndNormalizeWebhook()` in `packages/email-core`. This method checks that the provider supports webhook verification, fetches the adapter, and delegates verification and normalization to the adapter.

## Background / Context

- **Depends on:** SENTIMAIL-008, SENTIMAIL-009, SENTIMAIL-010 (email-core.ts exists with sendEmail)
- ROADMAP.md Phase 1.4 specifies: fetch adapter → delegate → return NormalizedWebhookEvent
- Raw body must be passed as string—never parse before verification (prevents signature bypass)
- Adapters use provider-specific verification (e.g. Svix for Resend) and throw `WebhookVerificationError` on bad signature
- See [packages/shared-types/src/normalized-webhook-event.ts](packages/shared-types/src/normalized-webhook-event.ts) for NormalizedWebhookEvent
- See [packages/shared-types/src/provider-capabilities.ts](packages/shared-types/src/provider-capabilities.ts) — `supportsWebhookVerification`

## Tech Stack & Constraints

- TypeScript
- Import `CapabilityNotSupported` from `@sentimail/shared-types`
- Adapter may throw `WebhookVerificationError` — emailCore propagates it (no catching/rewrapping)

## Research Step

Not required — straightforward delegation with capability check.

## Implementation Plan

1. Add method to `packages/email-core/src/email-core.ts`:
   - `verifyAndNormalizeWebhook(provider: string, rawBody: string, headers: Record<string, string>, webhookSecret: string): Promise<NormalizedWebhookEvent>`
   - Use `getAdapter(provider)` — throws if provider unknown
   - Capability check: if `adapter.capabilities.supportsWebhookVerification` is false → throw `new CapabilityNotSupported("Provider does not support webhook verification")`
   - Otherwise: `return adapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret)`
   - Do not catch WebhookVerificationError — let it propagate to caller

2. Add unit tests in `packages/email-core/src/__tests__/email-core.test.ts`:
   - Adapter with `supportsWebhookVerification: true`; delegate called with correct args → returns NormalizedWebhookEvent from adapter
   - Adapter with `supportsWebhookVerification: false` → throws CapabilityNotSupported
   - Unknown provider → throws (from getAdapter)
   - When adapter throws WebhookVerificationError, it propagates to caller (no catch)

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/email-core.ts` — add `verifyAndNormalizeWebhook` method
- `packages/email-core/src/__tests__/email-core.test.ts` — add tests for verifyAndNormalizeWebhook

## Acceptance Criteria

- `emailCore.verifyAndNormalizeWebhook(provider, rawBody, headers, webhookSecret)` calls `adapter.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret)` and returns its result when `supportsWebhookVerification` is true
- Adapter with `supportsWebhookVerification: false` → throws `CapabilityNotSupported`
- Unknown provider → throws (Error from getAdapter)
- When adapter throws `WebhookVerificationError`, it propagates to the caller (emailCore does not catch it)
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests only:
- Happy path delegation
- Capability rejection
- Unknown provider throws
- WebhookVerificationError propagation (adapter throws → caller receives it)

## Boundaries

**✅ Always do without asking:**

- Use `CapabilityNotSupported` from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Catching or rewrapping WebhookVerificationError
- Changing the method signature

**🚫 Never do:**

- Parse or modify rawBody before passing to adapter (verification must run on raw bytes)
- Import from `packages/providers/*`
