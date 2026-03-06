# SENTIMAIL-074 — Alert Processing System

## Goal

Create alert processing worker that handles fraud detection results and triggers appropriate notifications based on email delivery status.

## Background / Context

- Depends on SENTIMAIL-073 (email analysis worker)
- Implements alerting logic from `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Alert customers only if fraudulent emails were delivered
- Always alert internal team for fraud detection

## Tech Stack & Constraints

- BullMQ Worker for alert processing
- Integration with existing notification systems
- Database queries to determine delivery status from webhook events
- Proper alert escalation based on analysis results

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- BullMQ — job scheduling and worker communication patterns
- Node.js — email sending for alert notifications

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/email-queue/src/workers/alert-worker.ts` — new alert processing worker
- `packages/email-queue/src/alerts/alert-manager.ts` — alert logic and delivery status checking
- `packages/email-queue/src/alerts/notification-service.ts` — notification sending utilities
- `packages/email-queue/src/__tests__/alert-worker.test.ts` — alert worker tests

## Acceptance Criteria

- `AlertWorker` processes jobs from 'alert-processing' queue
- `AlertManager` determines email delivery status by querying webhook_events for email.delivered, email.opened, email.clicked
- For analysis result 'fraud' + delivery status 'delivered/opened/clicked': triggers both customer and internal alerts
- For analysis result 'fraud' + no delivery (bounced/failed): triggers internal alert only
- For analysis result 'suspicious': triggers internal alert only
- For analysis result 'legit': no alerts triggered
- `NotificationService` sends internal alerts to configured security email address
- Customer alerts include email subject, timestamp, and recommended actions
- Internal alerts include full analysis details, email content summary, and delivery status
- Worker schedules API key rotation job when fraud is detected
- Alert jobs include proper retry logic for notification failures
- Worker logs all alert decisions and delivery attempts
- Unit tests cover delivery status determination and alert routing logic

## Testing Scope

Unit tests for alert logic, integration tests for notification delivery.

## Boundaries

**✅ Always do:**
- Check delivery status before customer notifications
- Include comprehensive context in internal alerts
- Log all alert decisions for audit purposes

**⚠️ Ask before doing:**
- Adding new alert channels beyond email
- Changing alert criteria or escalation rules

**🚫 Never do:**
- Send customer alerts for non-delivered fraudulent emails
- Include sensitive analysis details in customer notifications