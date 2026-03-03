# SENTIMAIL-024 — Contract tests for resendAdapter using msw

## Goal

Write contract tests for the Resend adapter using Mock Service Worker (msw). Intercept all HTTP requests to the Resend API, return controlled responses, and assert that the adapter correctly maps inputs/outputs and throws the right typed errors. No real Resend account or credentials needed.

## Background / Context

- **Depends on:** SENTIMAIL-015 through SENTIMAIL-022 (full resendAdapter implementation)
- ROADMAP.md Phase 2.9 specifies: contract tests using msw—happy path sends, 401/429/5xx, webhook valid/invalid signature, template pagination, key create/delete. No real Resend account needed.
- **msw (Mock Service Worker)** intercepts HTTP at the network layer. In Node.js it hooks into the native `http`/`https` modules. Your code makes real `fetch` calls; msw catches them before they leave the process and returns the mock response you define. No live API, no credentials.
- See [packages/email-core/src/__tests__/email-core.test.ts](packages/email-core/src/__tests__/email-core.test.ts) for vitest patterns

## Tech Stack & Constraints

- Vitest for test runner
- msw for HTTP interception—use `http` handlers for Node.js (msw/node or msw@2 setup)
- Resend API base URL must be matched by msw handlers (e.g. `https://api.resend.com/*`)
- No real API keys—use placeholder like `re_test_xxx` in tests

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- msw — Node.js setup, `setupServer`, `http.get`/`http.post` handlers, request matching
- Resend — API endpoints and URL patterns (emails, templates, api-keys)

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add test script to `packages/providers/resend/package.json` if not present:
   - `"test": "vitest run"`

2. Create `packages/providers/resend/src/__tests__/resend-adapter.test.ts`:
   - Set up msw `setupServer` with handlers for Resend API
   - Use `beforeAll`/`afterAll` to start/stop the server
   - Use `afterEach` to reset handlers if needed

3. **send() tests:**
   - Happy path: POST to emails endpoint → 200 with `{ id: "msg_123" }` → assert `SendResult` has `ok: true`, `providerMessageId: "msg_123"`
   - 401 response → assert throws `ProviderAuthError`
   - 429 response → assert throws `ProviderRateLimitError`
   - 500 response → assert throws `ProviderServerError`

4. **verifyAndNormalizeWebhook() tests:**
   - Valid svix signature → assert returns `NormalizedWebhookEvent` with correct shape
   - Invalid signature → assert throws `WebhookVerificationError`

5. **listTemplates() tests:**
   - Happy path: GET templates → 200 with data array → assert `NormalizedTemplate[]` shape
   - Pagination: multiple pages → assert all pages fetched and flattened

6. **createApiKey() tests:**
   - Happy path: POST api-keys create → 200 with `{ id, key }` or similar → assert returns `{ id, secret }`

7. **deleteApiKey() tests:**
   - Happy path: DELETE api-keys/:id → 200 → assert resolves
   - 404 or error response → assert throws `ApiKeyDeleteError`

8. Run `pnpm test` for `packages/providers/resend` — all tests pass
9. Run `pnpm build` — must pass

## Files / Areas to Touch

- `packages/providers/resend/package.json` — ensure test script and vitest config
- `packages/providers/resend/src/__tests__/resend-adapter.test.ts` — new file

## Acceptance Criteria

- `pnpm test` in packages/providers/resend (or `pnpm turbo test`) passes
- send(): happy path returns SendResult with ok true and providerMessageId
- send(): 401 throws ProviderAuthError, 429 throws ProviderRateLimitError, 5xx throws ProviderServerError
- verifyAndNormalizeWebhook(): valid signature returns NormalizedWebhookEvent; invalid throws WebhookVerificationError
- listTemplates(): happy path returns NormalizedTemplate[]; pagination returns combined results
- createApiKey(): happy path returns { id, secret }
- deleteApiKey(): happy path resolves; error throws ApiKeyDeleteError
- No real Resend API calls—msw intercepts all requests
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit/contract tests only. Use msw to mock Resend API. Do not use real credentials. E2E smoke tests with live Resend are out of scope.

## Boundaries

**✅ Always do without asking:**

- Use msw for all HTTP interception
- Stay within the files listed above
- Mock Resend response shapes to match actual API (check docs)

**⚠️ Ask before doing:**

- Adding tests that require real network
- Changing adapter implementation to suit tests

**🚫 Never do:**

- Use real Resend API keys in tests
- Commit credentials
- Skip msw and hit live API
