# SENTIMAIL-014 — Export public surface from index.ts

## Goal

Wire the public API of `packages/email-core` by exporting `registerAdapter`, `emailCore`, and type re-exports from `index.ts`. Internal implementation details (registry, getAdapter, listAdapters) must not be exported.

## Background / Context

- **Depends on:** SENTIMAIL-008 through SENTIMAIL-013 (all prior Phase 1 tickets complete)
- ROADMAP.md Phase 1.7 specifies: export registerAdapter, emailCore, type re-exports only. Nothing internal is exported.
- `registerAdapter` is the only way for apps (e.g. api) to register provider adapters at startup
- `emailCore` is the singleton used by gateway, worker, and api for all email operations
- Type re-exports allow consumers to import types from `@sentimail/email-core` without depending on `@sentimail/shared-types` directly (optional convenience)
- See [packages/shared-types/src/index.ts](packages/shared-types/src/index.ts) for barrel export pattern

## Tech Stack & Constraints

- TypeScript
- `registerAdapter` must be the public name for the registry's register function
- No export of `getAdapter`, `listAdapters`, or the registry module itself

## Research Step

Not required — barrel export wiring only.

## Implementation Plan

1. Update `packages/email-core/src/index.ts`:
   - `export { registerAdapter } from "./registry.js"`
   - `export { emailCore } from "./email-core.js"`
   - Add type re-exports from `@sentimail/shared-types` for commonly used types: `EmailPayload`, `SendResult`, `NormalizedWebhookEvent`, `NormalizedTemplate`, `ProviderAdapter`, `ProviderCapabilities`, and the six error classes (or re-export the package: `export type { ... } from "@sentimail/shared-types"` — scope to types used by email-core callers)

2. Verify no internal exports:
   - `getAdapter` and `listAdapters` are NOT exported from index.ts
   - The `registry` module is NOT exported

3. Add a simple smoke test or type-check: `import { registerAdapter, emailCore } from "@sentimail/email-core"` resolves and `emailCore` has all five methods (sendEmail, verifyAndNormalizeWebhook, listTemplates, createApiKey, deleteApiKey)

4. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/index.ts` — replace placeholder with public exports

## Acceptance Criteria

- `import { registerAdapter, emailCore } from "@sentimail/email-core"` resolves without error
- `registerAdapter` is callable and accepts a ProviderAdapter
- `emailCore` has methods: `sendEmail`, `verifyAndNormalizeWebhook`, `listTemplates`, `createApiKey`, `deleteApiKey`
- Type re-exports: at least `EmailPayload`, `SendResult`, `NormalizedWebhookEvent`, `NormalizedTemplate`, `ProviderAdapter` importable from `@sentimail/email-core` (or consumers use shared-types; confirm re-export scope with ROADMAP)
- `getAdapter` and `listAdapters` are NOT in the public export surface (cannot be imported from `@sentimail/email-core`)
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

- Type-check or minimal smoke test that the public API is importable and correctly shaped
- Existing unit tests (registry, email-core) still pass

## Boundaries

**✅ Always do without asking:**

- Export only what ROADMAP specifies
- Stay within the files listed above

**⚠️ Ask before doing:**

- Exporting internal functions
- Adding type re-exports beyond what callers need (ROADMAP says "type re-exports only" — be minimal)

**🚫 Never do:**

- Export `getAdapter`, `listAdapters`, or the registry module
- Add new business logic (this ticket is wiring only)
