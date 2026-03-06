# SENTIMAIL-070 — Email Queue Core Package

## Goal

Create the email queue core package with per-provider queue setup and priority-based job scheduling.

## Background / Context

- Depends on SENTIMAIL-069 (Redis and BullMQ setup)
- Based on queue design from `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Follow existing package patterns in `packages/email-core` and `packages/vault`
- Per-provider isolation for rate limiting and failover

## Tech Stack & Constraints

- BullMQ for queue management
- TypeScript with proper error handling
- Environment-based configuration
- Follow existing monorepo package structure

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- BullMQ — queue creation, job options, and worker setup
- BullMQ — priority queues and job scheduling

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `packages/email-queue/package.json` — new package with BullMQ dependencies
- `packages/email-queue/src/index.ts` — main exports
- `packages/email-queue/src/queue-manager.ts` — queue creation and management
- `packages/email-queue/src/types.ts` — queue-specific type definitions
- `packages/email-queue/src/__tests__/queue-manager.test.ts` — queue manager tests

## Acceptance Criteria

- `EmailQueueManager` class creates provider-specific queues (email-resend, email-sendgrid, email-postmark)
- `EmailQueueManager` creates system queues (email-analysis, alert-processing, api-key-rotation)
- `createProviderQueue()` method accepts provider name and priority, returns configured Queue instance
- Provider queues have default job options: 3 attempts, exponential backoff (2s delay), removeOnComplete: 100, removeOnFail: 50
- `EmailPriority` enum defines CRITICAL=0, HIGH=1, NORMAL=2, LOW=3
- `scheduleEmailJob()` method accepts EmailJobData and priority, adds job to appropriate provider queue
- `scheduleAnalysisJob()` method accepts analysis job data with 30s delay option
- All queues use Redis connection from shared queue config
- Queue manager properly handles Redis connection errors
- Unit tests cover queue creation and job scheduling
- Package builds successfully with `pnpm build`

## Testing Scope

Unit tests with mocked Redis connection for queue operations.

## Boundaries

**✅ Always do:**
- Follow existing package structure and naming conventions
- Use proper TypeScript error handling
- Add comprehensive JSDoc documentation

**⚠️ Ask before doing:**
- Adding queue types beyond those specified
- Changing default job options or retry strategies

**🚫 Never do:**
- Hardcode Redis connection details
- Create actual Redis connections in unit tests