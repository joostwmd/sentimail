# SENTIMAIL-013 — Implement emailCore.createApiKey() and emailCore.deleteApiKey()

## Goal

Implement `emailCore.createApiKey()` and `emailCore.deleteApiKey()` in `packages/email-core`. Both methods check that the provider supports API key management, fetch the adapter, and delegate to the optional adapter methods.

## Background / Context

- **Depends on:** SENTIMAIL-008, SENTIMAIL-009, SENTIMAIL-010, SENTIMAIL-011, SENTIMAIL-012
- ROADMAP.md Phase 1.6 specifies: capability check → delegate for both methods
- Both `createApiKey` and `deleteApiKey` are optional on ProviderAdapter
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts):
  - `createApiKey?(name, permission): Promise<{ id, secret }>`
  - `deleteApiKey?(keyId, opts: { apiKey }): Promise<void>`
- Adapters may throw `ApiKeyDeleteError` on delete failure — emailCore propagates it

## Tech Stack & Constraints

- TypeScript
- Import `CapabilityNotSupported` from `@sentimail/shared-types`
- Must check: `supportsApiKeyManagement` capability AND presence of the respective method
- `permission` is `'full_access' | 'sending_access'`
- Do not catch `ApiKeyDeleteError` — let it propagate to caller

## Research Step

Not required — straightforward delegation with capability check.

## Implementation Plan

1. Add methods to `packages/email-core/src/email-core.ts`:

   **createApiKey:**
   - `createApiKey(provider: string, name: string, permission: 'full_access' | 'sending_access', opts: { apiKey: string }): Promise<{ id: string; secret: string }>`
   - Use `getAdapter(provider)` — throws if provider unknown
   - Capability check: if `adapter.capabilities.supportsApiKeyManagement` is false → throw `CapabilityNotSupported`
   - Capability check: if `adapter.createApiKey` is undefined → throw `CapabilityNotSupported`
   - Otherwise: `return adapter.createApiKey(name, permission)` (adapter interface does not currently pass apiKey; Phase 2 Resend adapter may extend usage)

   **deleteApiKey:**
   - `deleteApiKey(provider: string, keyId: string, opts: { apiKey: string }): Promise<void>`
   - Use `getAdapter(provider)` — throws if provider unknown
   - Capability check: if `adapter.capabilities.supportsApiKeyManagement` is false → throw `CapabilityNotSupported`
   - Capability check: if `adapter.deleteApiKey` is undefined → throw `CapabilityNotSupported`
   - Otherwise: `return adapter.deleteApiKey(keyId, { apiKey: opts.apiKey })`
   - Do not catch `ApiKeyDeleteError` — propagate to caller

2. Add unit tests in `packages/email-core/src/__tests__/email-core.test.ts`:
   - createApiKey: happy path delegation, capability false throws, method absent throws, unknown provider throws
   - deleteApiKey: happy path delegation, capability false throws, method absent throws, unknown provider throws
   - deleteApiKey: when adapter throws ApiKeyDeleteError, it propagates to caller

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/email-core.ts` — add `createApiKey` and `deleteApiKey` methods
- `packages/email-core/src/__tests__/email-core.test.ts` — add tests for both methods

## Acceptance Criteria

- `emailCore.createApiKey(provider, name, permission, { apiKey })` calls `adapter.createApiKey(name, permission)` and returns `{ id, secret }` when `supportsApiKeyManagement` is true and method exists
- `emailCore.deleteApiKey(provider, keyId, { apiKey })` calls `adapter.deleteApiKey(keyId, { apiKey })` when `supportsApiKeyManagement` is true and method exists
- Adapter with `supportsApiKeyManagement: false` → both methods throw `CapabilityNotSupported`
- Adapter with capability true but `createApiKey` or `deleteApiKey` undefined → respective method throws `CapabilityNotSupported`
- Unknown provider → throws (Error from getAdapter)
- When adapter throws `ApiKeyDeleteError`, it propagates to the caller
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests only:
- createApiKey: happy path, capability rejection, method absent, unknown provider
- deleteApiKey: happy path, capability rejection, method absent, unknown provider, ApiKeyDeleteError propagation

## Boundaries

**✅ Always do without asking:**

- Use `CapabilityNotSupported` from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Catching or rewrapping ApiKeyDeleteError
- Changing the ProviderAdapter interface in shared-types (that is out of scope)

**🚫 Never do:**

- Import from `packages/providers/*`
- Swallow ApiKeyDeleteError
