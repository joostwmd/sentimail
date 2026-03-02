# SENTIMAIL-006 — Define AnalysisResult and EmailJobData

## Goal

Add the `AnalysisResult` and `EmailJobData` TypeScript interfaces to `packages/shared-types`. These define the shapes for monitoring analysis outcomes and async queue job payloads.

## Background / Context

- **Depends on:** SENTIMAIL-001, SENTIMAIL-002 (scaffold and EmailPayload must exist; EmailJobData.payload uses EmailPayload)
- ROADMAP.md Phase 0.8 and 0.9 specify the exact field shapes
- `AnalysisResult` is produced by the analysis service and stored in `webhook_events.analysis_result`
- `EmailJobData` is the job payload type for BullMQ email send jobs (Phase 10)

## Tech Stack & Constraints

- TypeScript interfaces only
- `AnalysisResult.verdict` is literal union `'clean' | 'suspicious' | 'fraudulent'`
- `EmailJobData.payload` is `EmailPayload`

## Research Step

Not required — pure TypeScript interfaces.

## Implementation Plan

1. Create `packages/shared-types/src/analysis-result.ts` with:
   ```ts
   export interface AnalysisResult {
     passedGatewayCheck: boolean
     passedTemplateCheck: boolean
     passedLinkCheck: boolean
     suspiciousLinks: string[]
     verdict: 'clean' | 'suspicious' | 'fraudulent'
   }
   ```

2. Create `packages/shared-types/src/email-job-data.ts` with:
   ```ts
   import type { EmailPayload } from "./email-payload.js"

   export interface EmailJobData {
     orgId: string
     provider: string
     dedupeKey: string
     requestId: string
     payload: EmailPayload
   }
   ```

3. Update `packages/shared-types/src/index.ts` to export both

4. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/analysis-result.ts` — new file
- `packages/shared-types/src/email-job-data.ts` — new file
- `packages/shared-types/src/index.ts` — add exports

## Acceptance Criteria

- `AnalysisResult` has: `passedGatewayCheck`, `passedTemplateCheck`, `passedLinkCheck` (all boolean), `suspiciousLinks` (string[]), `verdict` (`'clean' | 'suspicious' | 'fraudulent'`)
- `EmailJobData` has: `orgId`, `provider`, `dedupeKey`, `requestId` (all string), `payload` (EmailPayload)
- `import type { AnalysisResult, EmailJobData } from "@sentimail/shared-types"` resolves
- `const a: AnalysisResult = { passedGatewayCheck: true, passedTemplateCheck: true, passedLinkCheck: true, suspiciousLinks: [], verdict: "clean" }` compiles
- `const j: EmailJobData = { orgId: "org_1", provider: "resend", dedupeKey: "k", requestId: "r", payload: { from: "a@b.com", to: ["c@d.com"] } }` compiles
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Optional type-check assertions. No runtime tests required.

## Boundaries

**✅ Always do without asking:**

- Follow ROADMAP §0.8 and §0.9 exactly
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing verdict literals or EmailJobData fields

**🚫 Never do:**

- Add validation logic
- Modify other packages
