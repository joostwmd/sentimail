# SENTIMAIL-004 — Define ProviderCapabilities

## Goal

Add the `ProviderCapabilities` TypeScript interface to `packages/shared-types`. This interface declares which optional features a provider adapter supports (templates, webhooks, API key management, etc.).

## Background / Context

- **Depends on:** SENTIMAIL-001 (packages/shared-types scaffold must exist)
- ROADMAP.md Phase 0.4 specifies the exact six boolean flags
- Used by `ProviderAdapter` (SENTIMAIL-005) as the `capabilities` field
- email-core uses these flags to gate calls to optional adapter methods

## Tech Stack & Constraints

- TypeScript interface only — no runtime code
- All fields are required booleans (no optional)

## Research Step

Not required — pure TypeScript interface.

## Implementation Plan

1. Create `packages/shared-types/src/provider-capabilities.ts` with:
   ```ts
   export interface ProviderCapabilities {
     supportsTemplates: boolean
     supportsTemplateSend: boolean
     supportsHtmlSend: boolean
     supportsWebhookVerification: boolean
     supportsApiKeyManagement: boolean
     supportsListTemplates: boolean
   }
   ```

2. Update `packages/shared-types/src/index.ts` to export:
   - `export type { ProviderCapabilities } from "./provider-capabilities.js"`

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/provider-capabilities.ts` — new file
- `packages/shared-types/src/index.ts` — add export

## Acceptance Criteria

- `ProviderCapabilities` has exactly six fields, all typed `boolean`: `supportsTemplates`, `supportsTemplateSend`, `supportsHtmlSend`, `supportsWebhookVerification`, `supportsApiKeyManagement`, `supportsListTemplates`
- `import type { ProviderCapabilities } from "@sentimail/shared-types"` resolves
- `const c: ProviderCapabilities = { supportsTemplates: true, supportsTemplateSend: true, supportsHtmlSend: true, supportsWebhookVerification: true, supportsApiKeyManagement: true, supportsListTemplates: true }` compiles
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

No unit tests required. Type-check verification via build and optional `satisfies` in a test file.

## Boundaries

**✅ Always do without asking:**

- Follow existing interface patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding or removing capability flags

**🚫 Never do:**

- Add runtime logic
- Modify other packages
