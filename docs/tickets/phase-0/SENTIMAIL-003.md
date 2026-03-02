# SENTIMAIL-003 — Define NormalizedWebhookEvent and NormalizedTemplate

## Goal

Add the `NormalizedWebhookEvent` and `NormalizedTemplate` TypeScript interfaces to `packages/shared-types`. These define the provider-agnostic shapes for webhook events and templates used across the webhook listener and template management flows.

## Background / Context

- **Depends on:** SENTIMAIL-001 (packages/shared-types scaffold must exist)
- ROADMAP.md Phase 0.5 and 0.6 specify the exact field shapes
- `NormalizedWebhookEvent` normalizes provider-specific webhook payloads (e.g. Resend) into a common shape
- `NormalizedTemplate` represents a template as returned by providers, before storage in DB
- Follow the barrel export pattern from [packages/db/src/index.ts](packages/db/src/index.ts)

## Tech Stack & Constraints

- TypeScript interfaces only — no runtime code
- `NormalizedWebhookEvent.type` is a union of specific literals plus `string` for extensibility
- `payload` is an inline object type, not a separate interface

## Research Step

Not required — pure TypeScript interface definitions.

## Implementation Plan

1. Create `packages/shared-types/src/normalized-webhook-event.ts` with:
   ```ts
   export interface NormalizedWebhookEvent {
     type: 'email.sent' | 'email.delivered' | 'email.bounced'
          | 'email.complained' | 'email.opened' | 'email.clicked' | string
     provider: string
     providerEventId: string
     timestamp: string
     payload: {
       emailId?: string
       templateId?: string
       from?: string
       to?: string[]
       subject?: string
       metadata?: Record<string, string>
       clickedLink?: string
     }
     raw: unknown
   }
   ```

2. Create `packages/shared-types/src/normalized-template.ts` with:
   ```ts
   export interface NormalizedTemplate {
     providerTemplateId: string
     name: string
     alias?: string
     createdAt: string
   }
   ```

3. Update `packages/shared-types/src/index.ts` to export both:
   - `export type { NormalizedWebhookEvent } from "./normalized-webhook-event.js"`
   - `export type { NormalizedTemplate } from "./normalized-template.js"`

4. Add type-check assertions if a test file exists: verify `type` accepts all literals and `string`

5. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/normalized-webhook-event.ts` — new file
- `packages/shared-types/src/normalized-template.ts` — new file
- `packages/shared-types/src/index.ts` — add exports

## Acceptance Criteria

- `NormalizedWebhookEvent` has: `type` (union including `'email.sent' | 'email.delivered' | 'email.bounced' | 'email.complained' | 'email.opened' | 'email.clicked' | string`), `provider`, `providerEventId`, `timestamp`, `payload` (with `emailId?`, `templateId?`, `from?`, `to?`, `subject?`, `metadata?`, `clickedLink?`), `raw`
- `NormalizedTemplate` has: `providerTemplateId`, `name`, optional `alias`, `createdAt`
- `import type { NormalizedWebhookEvent, NormalizedTemplate } from "@sentimail/shared-types"` resolves
- `const e: NormalizedWebhookEvent = { type: "email.sent", provider: "resend", providerEventId: "ev_1", timestamp: "2026-01-01T00:00:00Z", payload: {}, raw: null }` compiles
- `const t: NormalizedTemplate = { providerTemplateId: "tmpl_1", name: "Welcome", createdAt: "2026-01-01" }` compiles
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests: Optional type-check assertions using `satisfies`. No runtime tests required.

## Boundaries

**✅ Always do without asking:**

- Follow existing interface patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the `type` union or payload shape from ROADMAP spec

**🚫 Never do:**

- Add validation logic
- Modify other packages
