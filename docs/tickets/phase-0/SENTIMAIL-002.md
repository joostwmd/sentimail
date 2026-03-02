# SENTIMAIL-002 — Define EmailPayload and SendResult

## Goal

Add the `EmailPayload` and `SendResult` TypeScript interfaces to `packages/shared-types`. These define the input and output contracts for all email send operations in Sentimail.

## Background / Context

- **Depends on:** SENTIMAIL-001 (packages/shared-types scaffold must exist)
- ROADMAP.md Phase 0.2 and 0.3 specify the exact field shapes
- These types are the primary data contract for send operations across gateway, worker, and email-core
- Follow the barrel export pattern from [packages/db/src/index.ts](packages/db/src/index.ts) — re-export from index.ts

## Tech Stack & Constraints

- TypeScript interfaces only — no runtime code, no Zod, no validation logic
- Use `interface` (not `type`) as per ROADMAP examples
- All optional fields use `?` — no `Partial<>` or similar

## Research Step

Not required — pure TypeScript interface definitions. No external libraries involved.

## Implementation Plan

1. Create `packages/shared-types/src/email-payload.ts` with:
   ```ts
   export interface EmailPayload {
     from: string
     to: string[]
     subject?: string
     html?: string
     text?: string
     templateId?: string
     templateData?: Record<string, unknown>
     metadata?: Record<string, string>
     replyTo?: string
     cc?: string[]
     bcc?: string[]
   }
   ```

2. Create `packages/shared-types/src/send-result.ts` with:
   ```ts
   export interface SendResult {
     ok: boolean
     providerMessageId?: string
     statusCode?: number
     error?: string
   }
   ```

3. Update `packages/shared-types/src/index.ts` to export both:
   - `export type { EmailPayload } from "./email-payload.js"`
   - `export type { SendResult } from "./send-result.js"`
   - Use `.js` extensions if project uses `verbatimModuleSyntax`; otherwise omit

4. Add a simple type-check test in `packages/shared-types/src/email-payload.test-d.ts` or within a `__tests__` file using `satisfies` to verify shapes:
   - `const p: EmailPayload = { from: "a@b.com", to: ["c@d.com"] }` compiles
   - `const r: SendResult = { ok: true }` compiles

5. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/email-payload.ts` — new file
- `packages/shared-types/src/send-result.ts` — new file
- `packages/shared-types/src/index.ts` — add exports for EmailPayload and SendResult

## Acceptance Criteria

- `EmailPayload` has exactly: `from` (string), `to` (string[]), and optional `subject`, `html`, `text`, `templateId`, `templateData`, `metadata`, `replyTo`, `cc`, `bcc`
- `SendResult` has exactly: `ok` (boolean), and optional `providerMessageId`, `statusCode`, `error`
- `import type { EmailPayload, SendResult } from "@sentimail/shared-types"` resolves without error
- `const p: EmailPayload = { from: "a@b.com", to: ["c@d.com"] }` compiles
- `const r: SendResult = { ok: true, providerMessageId: "msg_123" }` compiles
- `pnpm build` passes from workspace root
- No TypeScript errors

## Testing Scope

Unit tests: Add a `.test-d.ts` or `__tests__/types.test.ts` file that uses `satisfies` to assert the interface shapes compile. No runtime assertions required.

## Boundaries

**✅ Always do without asking:**

- Follow existing interface patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding runtime dependencies
- Changing field names or types from ROADMAP spec

**🚫 Never do:**

- Add validation logic (Zod, etc.)
- Modify other packages
- Delete files not explicitly listed
