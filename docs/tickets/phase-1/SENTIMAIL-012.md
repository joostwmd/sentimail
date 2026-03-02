# SENTIMAIL-012 — Implement emailCore.listTemplates()

## Goal

Implement `emailCore.listTemplates()` in `packages/email-core`. This method checks that the provider supports listing templates, fetches the adapter, and delegates to the optional `adapter.listTemplates()`.

## Background / Context

- **Depends on:** SENTIMAIL-008, SENTIMAIL-009, SENTIMAIL-010, SENTIMAIL-011
- ROADMAP.md Phase 1.5 specifies: capability check → delegate → return NormalizedTemplate[]
- `listTemplates` is an optional method on ProviderAdapter — adapters may omit it when `supportsListTemplates` is false
- See [packages/shared-types/src/normalized-template.ts](packages/shared-types/src/normalized-template.ts) for NormalizedTemplate
- See [packages/shared-types/src/provider-adapter.ts](packages/shared-types/src/provider-adapter.ts) — `listTemplates?` is optional

## Tech Stack & Constraints

- TypeScript
- Import `CapabilityNotSupported` from `@sentimail/shared-types`
- Must check both: `supportsListTemplates` capability AND presence of `adapter.listTemplates` method
- If capability is true but method is absent (shouldn't happen for well-formed adapters), throw CapabilityNotSupported

## Research Step

Not required — straightforward delegation with capability check.

## Implementation Plan

1. Add method to `packages/email-core/src/email-core.ts`:
   - `listTemplates(provider: string, apiKey: string): Promise<NormalizedTemplate[]>`
   - Use `getAdapter(provider)` — throws if provider unknown
   - Capability check: if `adapter.capabilities.supportsListTemplates` is false → throw `new CapabilityNotSupported("Provider does not support listing templates")`
   - Capability check: if `adapter.listTemplates` is undefined or null → throw `new CapabilityNotSupported("Provider does not implement listTemplates")`
   - Otherwise: `return adapter.listTemplates({ apiKey })`

2. Add unit tests in `packages/email-core/src/__tests__/email-core.test.ts`:
   - Adapter with `supportsListTemplates: true` and `listTemplates` method; delegate called → returns NormalizedTemplate[] from adapter
   - Adapter with `supportsListTemplates: false` → throws CapabilityNotSupported
   - Adapter with `supportsListTemplates: true` but no `listTemplates` method → throws CapabilityNotSupported
   - Unknown provider → throws (from getAdapter)

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/email-core.ts` — add `listTemplates` method
- `packages/email-core/src/__tests__/email-core.test.ts` — add tests for listTemplates

## Acceptance Criteria

- `emailCore.listTemplates(provider, apiKey)` calls `adapter.listTemplates({ apiKey })` and returns its result when `supportsListTemplates` is true and method exists
- Adapter with `supportsListTemplates: false` → throws `CapabilityNotSupported`
- Adapter with `supportsListTemplates: true` but `listTemplates` undefined → throws `CapabilityNotSupported`
- Unknown provider → throws (Error from getAdapter)
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests only:
- Happy path delegation
- Capability rejection (supportsListTemplates false)
- Optional method absent (CapabilityNotSupported)
- Unknown provider throws

## Boundaries

**✅ Always do without asking:**

- Use `CapabilityNotSupported` from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the method signature (e.g. wrapping apiKey in options object is already specified)

**🚫 Never do:**

- Import from `packages/providers/*`
- Assume listTemplates is always present when capability is true (defensive check)
