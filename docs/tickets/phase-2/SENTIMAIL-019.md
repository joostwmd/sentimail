# SENTIMAIL-019 — Implement listTemplates() on resendAdapter

## Goal

Implement the `listTemplates()` method on the Resend adapter. Call the Resend templates API with pagination, collect all results, and map them to `NormalizedTemplate[]`.

## Background / Context

- **Depends on:** SENTIMAIL-015, SENTIMAIL-016, SENTIMAIL-017, SENTIMAIL-018
- ROADMAP.md Phase 2.5 specifies: paginate resend.templates.list(), map → NormalizedTemplate[]
- See [packages/shared-types/src/normalized-template.ts](packages/shared-types/src/normalized-template.ts) for NormalizedTemplate
- Resend templates API may return paginated results; adapter must fetch all pages and flatten into a single array

## Tech Stack & Constraints

- TypeScript
- Resend SDK: `resend.templates.list()` — check for pagination params (e.g. page, limit) and response shape
- Map: `providerTemplateId`, `name`, `alias`, `createdAt` to NormalizedTemplate

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- Resend — templates.list() API, pagination parameters, response structure (data array, next page token, etc.)

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `listTemplates()` to `packages/providers/resend/src/resend-adapter.ts`:
   - Signature: `listTemplates(opts: { apiKey: string }): Promise<NormalizedTemplate[]>`
   - Instantiate Resend client with opts.apiKey
   - Call `templates.list()` in a loop until no more pages (or single call if no pagination)
   - Map each Resend template to NormalizedTemplate: `providerTemplateId`, `name`, `alias`, `createdAt`
   - Return flattened array

2. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — add listTemplates method

## Acceptance Criteria

- `resendAdapter.listTemplates({ apiKey })` returns `NormalizedTemplate[]` with correct providerTemplateId, name, alias, createdAt
- Pagination is handled—all pages are fetched and combined
- Empty result returns `[]`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Contract tests in SENTIMAIL-024 cover listTemplates with pagination. This ticket delivers the implementation only.

## Boundaries

**✅ Always do without asking:**

- Use NormalizedTemplate from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Changing the method signature
- Adding filters or options not in ProviderAdapter interface

**🚫 Never do:**

- Import from email-core
- Return provider-specific types
