# SENTIMAIL-016 — Declare resendAdapter capabilities

## Goal

Declare the `ProviderCapabilities` constant for the Resend adapter. All six capability flags are `true`—Resend supports templates, template send, HTML send, webhook verification, API key management, and listing templates.

## Background / Context

- **Depends on:** SENTIMAIL-015 (packages/providers/resend scaffold must exist)
- ROADMAP.md Phase 2.2 specifies: declare capabilities (all true for Resend)
- See [packages/shared-types/src/provider-capabilities.ts](packages/shared-types/src/provider-capabilities.ts) for the ProviderCapabilities interface
- This is a small, standalone ticket—no Resend API calls, only a typed constant

## Tech Stack & Constraints

- TypeScript
- Import `ProviderCapabilities` from `@sentimail/shared-types`
- All six fields must be `true`: supportsTemplates, supportsTemplateSend, supportsHtmlSend, supportsWebhookVerification, supportsApiKeyManagement, supportsListTemplates

## Research Step

Not required — Resend documentation confirms all capabilities are supported.

## Implementation Plan

1. Create `packages/providers/resend/src/capabilities.ts`:
   - Export a constant `resendCapabilities: ProviderCapabilities` with all six fields set to `true`
   - Use `as const` or explicit typing for type safety

2. Export `resendCapabilities` from `packages/providers/resend/src/index.ts` (or keep internal until SENTIMAIL-022—the adapter will consume it; index export is wiring only in 022)

3. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/capabilities.ts` — new file
- `packages/providers/resend/src/index.ts` — optional: export capabilities if needed for tests (or the adapter file imports it directly; index exports come in SENTIMAIL-022)

## Acceptance Criteria

- `resendCapabilities` exists and satisfies `ProviderCapabilities`
- All six fields are `true`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

No unit tests required. Capability declaration is straightforward and will be exercised by contract tests in SENTIMAIL-024.

## Boundaries

**✅ Always do without asking:**

- Use ProviderCapabilities from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Setting any capability to `false` without explicit ROADMAP change
- Creating files not listed above

**🚫 Never do:**

- Call Resend API
- Import from email-core (this package depends only on shared-types)
