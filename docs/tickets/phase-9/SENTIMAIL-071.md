# SENTIMAIL-071 — Webhook Correlation Hash System

## Goal

Add correlation hash generation and storage to support webhook-to-email matching when provider event IDs are unreliable.

## Background / Context

- Depends on SENTIMAIL-067 (email analysis schema with correlation_hash column)
- Based on correlation strategy from `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Hash combines recipient + subject + timestamp window for reliable matching
- Follow existing patterns in `packages/email-core` for email processing

## Tech Stack & Constraints

- Node.js crypto module for hash generation
- 1-minute timestamp window for correlation
- Store hash in sent_emails table during email send
- Use hash for webhook matching when provider event ID unavailable

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- Node.js crypto — hash generation with SHA-256
- BullMQ — job data patterns and unique job identification

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/email-core/src/correlation.ts` — new correlation hash utilities
- `packages/email-core/src/email-service.ts` — integrate hash generation during send
- `packages/email-core/src/__tests__/correlation.test.ts` — correlation hash tests

## Acceptance Criteria

- `generateCorrelationHash()` function accepts EmailPayload and returns 16-character hex string
- Hash generation uses format: `${to}:${subject}:${Math.floor(Date.now() / 60000)}`
- Hash uses SHA-256 algorithm and takes first 16 characters of hex digest
- `findEmailByCorrelationHash()` function searches sent_emails by correlation_hash
- Hash generation handles multiple recipients by using first recipient
- Hash generation handles empty/null subjects by using empty string
- Correlation hash stored in sent_emails.correlation_hash during email send process
- Hash matching works across 1-minute timestamp windows
- Unit tests cover hash generation consistency and edge cases
- Unit tests verify hash matching with time window variations
- No TypeScript errors in email-core package

## Testing Scope

Unit tests for hash generation, consistency, and matching logic.

## Boundaries

**✅ Always do:**
- Use consistent hash algorithm (SHA-256)
- Handle edge cases for empty/null email fields
- Follow existing email-core patterns

**⚠️ Ask before doing:**
- Changing hash algorithm or format
- Modifying timestamp window beyond 1 minute

**🚫 Never do:**
- Store sensitive email content in hash
- Create hashes that could collide easily