# SENTIMAIL-009 — Create adapter registry

## Goal

Implement the adapter registry in `packages/email-core`: `registerAdapter()`, `getAdapter()`, and `listAdapters()`. This is the internal storage that maps provider identifiers to `ProviderAdapter` instances.

## Background / Context

- **Depends on:** SENTIMAIL-008 (packages/email-core scaffold must exist)
- ROADMAP.md Phase 1.2 specifies: registerAdapter(), getAdapter(), listAdapters()
- The registry is internal—not exported in the public surface (that happens in SENTIMAIL-014)
- Adapters are keyed by `adapter.id` (e.g. "resend")
- Core architectural invariant: email-core is the only layer that knows about adapters
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts) for the ProviderAdapter interface

## Tech Stack & Constraints

- TypeScript
- `Map<string, ProviderAdapter>` for in-memory storage
- `getAdapter("unknown")` throws a plain `Error` with a clear message
- No persistence — registry is process-scoped

## Research Step

Not required — simple Map-based registry pattern.

## Implementation Plan

1. Create `packages/email-core/src/registry.ts`:
   - Internal `Map<string, ProviderAdapter>` (not exported)
   - `registerAdapter(adapter: ProviderAdapter): void` — stores by `adapter.id`, overwrites if same id
   - `getAdapter(provider: string): ProviderAdapter` — returns adapter or throws `Error` if not found
   - `listAdapters(): ProviderAdapter[]` — returns array of all registered adapters

2. Add unit tests in `packages/email-core/src/__tests__/registry.test.ts`:
   - registerAdapter stores adapter; getAdapter returns it
   - getAdapter with unknown provider throws Error
   - listAdapters returns all registered adapters
   - Registering same id twice overwrites (last wins)

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/registry.ts` — new file
- `packages/email-core/src/__tests__/registry.test.ts` — new file
- `packages/email-core/package.json` — add vitest devDependency and test script if not present

## Acceptance Criteria

- `registerAdapter(adapter)` stores the adapter; subsequent `getAdapter(adapter.id)` returns it
- `getAdapter("resend")` returns the adapter when "resend" is registered
- `getAdapter("unknown")` throws `Error` with message indicating provider not found
- `listAdapters()` returns an array of all registered adapters (e.g. `[adapter1, adapter2]`)
- Registering an adapter with the same `id` as an existing one overwrites the previous
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests for all three functions:
- registerAdapter + getAdapter happy path
- getAdapter with unknown provider throws
- listAdapters returns correct adapters
- Overwrite behavior when same id registered twice

## Boundaries

**✅ Always do without asking:**

- Follow existing patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Exporting `getAdapter` or `listAdapters` from the package (they remain internal)
- Adding persistence or external storage

**🚫 Never do:**

- Import from `packages/providers/*` — this package knows only the ProviderAdapter interface
- Export the internal Map
