# SENTIMAIL-009 — Create adapter registry

## Goal

Implement the adapter registry in `packages/email-core`: `registerAdapter()` and `getAdapter()`. Single adapter per deployment — only one adapter is registered at startup and available at runtime.

## Background / Context

- **Depends on:** SENTIMAIL-008 (packages/email-core scaffold must exist)
- ROADMAP.md Phase 1.2 specifies: registerAdapter(), getAdapter()
- Deployment model: self-hosted via Docker, one provider per deployment (e.g. Resend OR Sendgrid)
- The registry is internal — not exported in the public surface (that happens in SENTIMAIL-014)
- Core architectural invariant: email-core is the only layer that knows about adapters
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts) for the ProviderAdapter interface

## Tech Stack & Constraints

- TypeScript
- Single `ProviderAdapter | null` for in-memory storage (not a Map)
- `getAdapter()` — no provider parameter; returns the one adapter or throws
- `getAdapter()` throws plain `Error` with clear message when no adapter registered
- No persistence — registry is process-scoped

## Research Step

Not required — simple single-adapter registry pattern.

## Implementation Plan

1. Create `packages/email-core/src/registry.ts`:
   - Internal single adapter variable (not exported)
   - `registerAdapter(adapter: ProviderAdapter): void` — stores the adapter, overwrites if called again
   - `getAdapter(): ProviderAdapter` — returns adapter or throws `Error` if none registered

2. Add unit tests in `packages/email-core/src/__tests__/registry.test.ts`:
   - registerAdapter stores adapter; getAdapter returns it
   - getAdapter with no adapter registered throws Error
   - Registering a second adapter overwrites the first (last wins)

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/registry.ts` — new file
- `packages/email-core/src/__tests__/registry.test.ts` — new file
- `packages/email-core/package.json` — add vitest devDependency and test script if not present

## Acceptance Criteria

- `registerAdapter(adapter)` stores the adapter; subsequent `getAdapter()` returns it
- `getAdapter()` returns the adapter when one is registered
- `getAdapter()` throws `Error` with message indicating no adapter registered when none configured
- Registering a second adapter overwrites the first
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests:
- registerAdapter + getAdapter happy path
- getAdapter with no adapter registered throws
- Overwrite behavior when adapter registered twice

## Boundaries

**✅ Always do without asking:**

- Follow existing patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Exporting `getAdapter` from the package (it remains internal)
- Adding persistence or external storage

**🚫 Never do:**

- Import from `packages/providers/*` — this package knows only the ProviderAdapter interface
- Export the internal adapter storage
- Support multiple adapters (single-adapter per deployment only)
