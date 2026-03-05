# SENTIMAIL-046 — tRPC Error Mapping Middleware

## Goal

Add tRPC middleware that catches provider-specific errors thrown by send procedures and maps them to appropriate `TRPCError` codes and HTTP status. No provider-specific language in error messages.

## Background / Context

- Depends on SENTIMAIL-045 (send procedures throw provider errors)
- ROADMAP Phase 5.5: Error mapping
- Provider adapters throw: `ProviderAuthError`, `ProviderRateLimitError`, `CapabilityNotSupported`, `ProviderServerError`
- tRPC middleware catches these and returns structured errors

## Tech Stack & Constraints

- tRPC middleware (not Hono middleware)
- Use error classes from `@sentimail/shared-types` for `instanceof` checks
- Generic messages only

## Implementation Plan

### 1. Error mapping

1.1. In `apps/gateway/src/trpc/` (e.g. `middleware.ts` or in `index.ts`):

| Error Class | TRPC Code | HTTP (approx) | Generic message |
|-------------|-----------|---------------|-----------------|
| ProviderAuthError | UNAUTHORIZED | 401 | "Authentication failed" |
| ProviderRateLimitError | TOO_MANY_REQUESTS | 429 | "Rate limit exceeded" |
| CapabilityNotSupported | UNPROCESSABLE_CONTENT | 422 | "Request not supported" |
| ProviderServerError | BAD_GATEWAY | 502 | "Provider error" |

1.2. Use `t.procedure.use()` to wrap the next middleware; in the inner `next()`, catch errors and rethrow as `TRPCError` with correct code
1.3. Unknown errors: `INTERNAL_SERVER_ERROR`, message "Internal error" — no stack or provider details

### 2. Integration

2.1. Apply error-mapping middleware to the send-mail router (or globally to bearer procedures)
2.2. Ensure tRPC/Hono surfaces correct HTTP status for each TRPCError code

### 3. Tests

3.1. Create `apps/gateway/src/__tests__/error-mapping.test.ts`:
   - Mock `sendEmail` to throw each error type
   - Call procedure, assert correct TRPCError code and message
   - Verify no provider-specific strings in response

## Files / Areas to Touch

- `apps/gateway/src/trpc/middleware/error-mapping.ts` — new (or inline in trpc setup)
- `apps/gateway/src/trpc/routers/send-mail.ts` — wrap with error middleware
- `apps/gateway/src/__tests__/error-mapping.test.ts` — new

## Acceptance Criteria

- ProviderAuthError → UNAUTHORIZED
- ProviderRateLimitError → TOO_MANY_REQUESTS
- CapabilityNotSupported → UNPROCESSABLE_CONTENT
- ProviderServerError → BAD_GATEWAY
- Unknown errors → INTERNAL_SERVER_ERROR, generic message
- All tests pass
- `pnpm build` succeeds from root

## Testing Scope

- Unit tests with mocked `sendEmail` throwing each error type

## Boundaries

**✅ Always do without asking:**

- Use error classes from @sentimail/shared-types
- Generic messages only

**⚠️ Ask before doing:**

- New error mappings for new provider error types

**🚫 Never do:**

- Include provider names or provider-specific text in responses
- Expose stack traces
