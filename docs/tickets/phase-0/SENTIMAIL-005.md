# SENTIMAIL-005 — Define ProviderAdapter interface

## Goal

Add the `ProviderAdapter` TypeScript interface to `packages/shared-types`. This is the core contract that all email provider adapters (Resend, future providers) must implement.

## Background / Context

- **Depends on:** SENTIMAIL-002, SENTIMAIL-003, SENTIMAIL-004 (EmailPayload, SendResult, NormalizedWebhookEvent, NormalizedTemplate, ProviderCapabilities must exist)
- ROADMAP.md Phase 0.7 specifies the exact interface
- Core architectural invariant: gateway and worker never import from providers directly — they call email-core, which dispatches to a registered ProviderAdapter
- `listTemplates`, `createApiKey`, `deleteApiKey` are optional — adapters may omit them if capability is false

## Tech Stack & Constraints

- TypeScript interface only — no implementation
- Required: `id`, `capabilities`, `send()`, `verifyAndNormalizeWebhook()`
- Optional: `listTemplates?`, `createApiKey?`, `deleteApiKey?`
- `permission` in `createApiKey` is `'full_access' | 'sending_access'`

## Research Step

Not required — interface definition only. Adapter implementations (e.g. Resend) come in Phase 2.

## Implementation Plan

1. Create `packages/shared-types/src/provider-adapter.ts` importing:
   - `EmailPayload` from `./email-payload.js`
   - `SendResult` from `./send-result.js`
   - `ProviderCapabilities` from `./provider-capabilities.js`
   - `NormalizedWebhookEvent` from `./normalized-webhook-event.js`
   - `NormalizedTemplate` from `./normalized-template.js`

2. Define the interface:
   ```ts
   export interface ProviderAdapter {
     readonly id: string
     readonly capabilities: ProviderCapabilities
     send(payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>
     verifyAndNormalizeWebhook(
       rawBody: string,
       headers: Record<string, string>,
       webhookSecret: string
     ): Promise<NormalizedWebhookEvent>
     listTemplates?(opts: { apiKey: string }): Promise<NormalizedTemplate[]>
     createApiKey?(name: string, permission: 'full_access' | 'sending_access'): Promise<{ id: string; secret: string }>
     deleteApiKey?(keyId: string, opts: { apiKey: string }): Promise<void>
   }
   ```

3. Update `packages/shared-types/src/index.ts` to export `ProviderAdapter`

4. Add a type-check: create a stub object that `satisfies ProviderAdapter` with only required methods — compiles. Create another stub with all methods including optional — also compiles.

5. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/provider-adapter.ts` — new file
- `packages/shared-types/src/index.ts` — add export

## Acceptance Criteria

- `ProviderAdapter` has `readonly id: string`, `readonly capabilities: ProviderCapabilities`
- `send(payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>` is required
- `verifyAndNormalizeWebhook(rawBody, headers, webhookSecret): Promise<NormalizedWebhookEvent>` is required
- `listTemplates?`, `createApiKey?`, `deleteApiKey?` are optional (method names with `?`)
- A stub `{ id: "x", capabilities: {...}, send: async () => ({ ok: true }), verifyAndNormalizeWebhook: async () => ({ ... }) }` satisfies `ProviderAdapter` and compiles
- A stub that omits `listTemplates`, `createApiKey`, `deleteApiKey` also satisfies `ProviderAdapter`
- `import type { ProviderAdapter } from "@sentimail/shared-types"` resolves
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests: Type-check assertions using `satisfies ProviderAdapter` for minimal and full stub. No runtime tests.

## Boundaries

**✅ Always do without asking:**

- Follow ROADMAP §0.7 exactly
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing method signatures or parameter types

**🚫 Never do:**

- Add an implementation (e.g. a ResendAdapter class) — that is Phase 2
- Modify other packages
