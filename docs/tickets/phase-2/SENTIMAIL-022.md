# SENTIMAIL-022 — Export resendAdapter as named export

## Goal

Wire the public export surface of `packages/providers/resend`. Export `resendAdapter` as a named export from `index.ts` so that apps (e.g. api) can import and register it at startup.

## Background / Context

- **Depends on:** SENTIMAIL-015 through SENTIMAIL-021 (all adapter methods implemented)
- ROADMAP.md Phase 2.8 specifies: export resendAdapter as named export
- apps/api will `import { resendAdapter } from "@sentimail/providers-resend"` and call `registerAdapter(resendAdapter)` at startup
- See [packages/email-core/src/index.ts](packages/email-core/src/index.ts) for similar barrel export pattern

## Tech Stack & Constraints

- TypeScript
- Only `resendAdapter` is exported—internal modules (capabilities, etc.) stay internal
- No re-exports of shared-types—consumers that need types use @sentimail/shared-types or @sentimail/email-core

## Research Step

Not required — barrel export wiring only.

## Implementation Plan

1. Update `packages/providers/resend/src/index.ts`:
   - `export { resendAdapter } from "./resend-adapter.js"`
   - Remove placeholder comment or keep minimal comment
   - Ensure resend-adapter.ts exports the `resendAdapter` object

2. Verify `resendAdapter` satisfies `ProviderAdapter`:
   - Has `id`, `capabilities`, `send`, `verifyAndNormalizeWebhook`, `listTemplates`, `createApiKey`, `deleteApiKey`

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/index.ts` — replace placeholder with export

## Acceptance Criteria

- `import { resendAdapter } from "@sentimail/providers-resend"` resolves without error
- `resendAdapter` has `id: "resend"` and `capabilities` with all six flags true
- `resendAdapter` has methods: `send`, `verifyAndNormalizeWebhook`, `listTemplates`, `createApiKey`, `deleteApiKey`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Type-check that the export is correctly shaped. Contract tests in SENTIMAIL-024 exercise the adapter via this import.

## Boundaries

**✅ Always do without asking:**

- Export only resendAdapter
- Stay within the files listed above

**⚠️ Ask before doing:**

- Exporting internal modules (capabilities, etc.)
- Adding type re-exports

**🚫 Never do:**

- Export internal implementation details
- Add new business logic (this ticket is wiring only)
