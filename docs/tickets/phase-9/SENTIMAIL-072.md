# SENTIMAIL-072 — Enhanced Webhook Processing Pipeline

## Goal

Update gateway webhook processing to use new event normalization, correlation matching, and analysis job scheduling.

## Background / Context

- Depends on SENTIMAIL-066 (Resend event normalizer), SENTIMAIL-070 (email queue), SENTIMAIL-071 (correlation hash)
- Replace existing webhook processing in gateway with enhanced pipeline
- Follow existing webhook route patterns in `apps/gateway/src/routes/webhook.ts`
- Implement sent_by detection and analysis scheduling logic

## Tech Stack & Constraints

- Hono framework for webhook routes
- Integration with email queue manager
- Database operations via Drizzle ORM
- Proper error handling without failing webhook responses

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- Hono — request body parsing and error handling
- BullMQ — job scheduling with delays and priorities

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `apps/gateway/src/routes/webhook.ts` — update webhook processing logic
- `apps/gateway/src/services/webhook-processor.ts` — new webhook processing service
- `apps/gateway/src/services/__tests__/webhook-processor.test.ts` — webhook processor tests

## Acceptance Criteria

- `processWebhookEvent()` function stores raw webhook in webhook_events table
- Function attempts correlation hash matching to find corresponding sent_email
- When no matching email found, marks as external email and schedules immediate analysis (CRITICAL priority)
- When matching email found, determines sent_by using template ID and gateway_request_id
- For sent_by='system', skips analysis scheduling entirely
- For sent_by='app', schedules analysis with 30s delay (NORMAL priority)  
- For sent_by='external', schedules immediate analysis (CRITICAL priority)
- Early trigger events (bounced, failed, suppressed) cancel delay and start immediate analysis
- Analysis jobs include sent_email_id, webhook_event_id, and priority in job data
- Webhook processing never throws errors that would cause 500 responses
- All webhook events stored regardless of processing errors
- Integration tests cover external email detection and analysis scheduling
- Existing webhook signature verification continues to work

## Testing Scope

Unit tests for webhook processor service, integration tests for analysis scheduling.

## Boundaries

**✅ Always do:**
- Maintain existing webhook signature verification
- Store all webhook events regardless of processing success
- Follow existing error handling patterns

**⚠️ Ask before doing:**
- Changing webhook response format or status codes
- Adding new analysis trigger conditions

**🚫 Never do:**
- Break existing webhook verification with providers
- Cause webhook endpoints to return 500 errors due to processing failures