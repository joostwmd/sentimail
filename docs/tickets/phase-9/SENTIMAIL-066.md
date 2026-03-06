# SENTIMAIL-066 — Resend Event Normalizer Class

## Goal

Create event-specific normalization methods for Resend webhooks using the new discriminated union types from SENTIMAIL-065.

## Background / Context

- Depends on SENTIMAIL-065 (enhanced webhook event types)
- Replace current `mapResendToNormalized` function in `packages/providers/resend/src/resend-adapter.ts`
- Follow class-based pattern for better organization and testability
- See existing adapter patterns in same file for error handling

## Tech Stack & Constraints

- TypeScript classes with method-based organization
- Maintain existing Svix webhook verification
- Use new discriminated union types from SENTIMAIL-065

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- Resend — webhook payload structure for all event types
- TypeScript — class method patterns and type narrowing

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/providers/resend/src/resend-adapter.ts` — add ResendEventNormalizer class and update mapResendToNormalized
- `packages/providers/resend/src/__tests__/resend-adapter.test.ts` — add tests for new normalizer methods

## Acceptance Criteria

- `ResendEventNormalizer` class has private `createBaseEvent()` method that extracts common fields
- `normalizeEmailSent()` method returns `EmailSentEvent` with correct type discrimination
- `normalizeEmailClicked()` method extracts click data (link, ipAddress, userAgent, timestamp) into `clickData` object
- `normalizeEmailBounced()` method extracts bounce data (type, subType, message, diagnosticCodes) into `bounceData` object
- `normalizeEmailFailed()` method extracts failure reason into `failureData` object
- `normalizeEmailDelivered()`, `normalizeEmailOpened()`, `normalizeEmailComplained()`, `normalizeEmailDelayed()` methods return appropriate event types
- Updated `mapResendToNormalized()` function uses switch statement to call appropriate normalizer method
- All existing webhook verification tests pass
- New tests cover each event type normalization
- No TypeScript errors

## Testing Scope

Unit tests for each normalizer method with mock Resend webhook payloads.

## Boundaries

**✅ Always do:**
- Follow existing error handling patterns in resend-adapter.ts
- Maintain backward compatibility with webhook verification
- Use proper TypeScript typing for all methods

**⚠️ Ask before doing:**
- Adding normalization for event types not in acceptance criteria
- Changing existing webhook verification logic

**🚫 Never do:**
- Break existing webhook signature verification
- Modify Svix integration patterns