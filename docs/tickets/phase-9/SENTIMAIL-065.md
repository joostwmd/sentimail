# SENTIMAIL-065 — Enhanced Webhook Event Types

## Goal

Add discriminated union types and event-specific interfaces for normalized webhook events to support type-safe event processing and analysis.

## Background / Context

- Depends on existing webhook normalization in `packages/shared-types/src/normalized-webhook-event.ts`
- Current implementation has basic `NormalizedWebhookEvent` interface that needs enhancement
- Follow TypeScript discriminated union patterns for type safety
- See existing type patterns in `packages/shared-types/src/email-payload.ts`

## Tech Stack & Constraints

- TypeScript discriminated unions
- Maintain backward compatibility with existing webhook processing
- Follow existing shared-types patterns

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- TypeScript — discriminated unions and type guards
- TypeScript — interface inheritance patterns

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/shared-types/src/normalized-webhook-event.ts` — replace with enhanced event types
- `packages/shared-types/src/index.ts` — export new types

## Acceptance Criteria

- `BaseNormalizedEvent` interface contains common fields across all events
- `EmailClickedEvent` extends base with required `clickData` object containing `link`, optional `ipAddress`, `userAgent`, `timestamp`
- `EmailBouncedEvent` extends base with required `bounceData` object containing `type: 'Permanent' | 'Temporary'`, optional `subType`, `message`, `diagnosticCodes`
- `EmailFailedEvent` extends base with required `failureData` object containing optional `reason`
- `EmailSentEvent`, `EmailDeliveredEvent`, `EmailOpenedEvent`, `EmailComplainedEvent`, `EmailDelayedEvent` extend base with no additional fields
- `NormalizedWebhookEvent` is discriminated union of all event types
- Type guards `isClickEvent()`, `isBounceEvent()`, `isFailureEvent()`, `isDeliveryEvent()` work correctly
- All existing tests continue to pass
- No TypeScript errors in dependent packages

## Testing Scope

Unit tests only for type guards and interface validation.

## Boundaries

**✅ Always do:**
- Follow existing TypeScript patterns in shared-types
- Maintain backward compatibility with current webhook processing
- Add proper JSDoc comments for new interfaces

**⚠️ Ask before doing:**
- Adding new event types not specified in acceptance criteria
- Changing existing field names or types

**🚫 Never do:**
- Break existing webhook processing functionality
- Remove existing fields without migration plan