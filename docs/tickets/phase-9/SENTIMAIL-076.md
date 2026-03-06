# SENTIMAIL-076 — Queue Worker Integration

## Goal

Integrate all queue workers (analysis, alerts) into the gateway app startup process and ensure proper worker lifecycle management.

## Background / Context

- Depends on SENTIMAIL-073 (analysis worker), SENTIMAIL-074 (alert worker)
- Workers need to start with gateway app and handle graceful shutdown
- Follow existing service startup patterns in gateway
- Proper error handling and worker health monitoring

## Tech Stack & Constraints

- BullMQ Worker lifecycle management
- Node.js process signal handling for graceful shutdown
- Integration with existing gateway startup sequence
- Proper error logging and health checks

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- BullMQ — worker lifecycle, graceful shutdown, and error handling
- Node.js — process signal handling and cleanup

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `apps/gateway/src/workers/worker-manager.ts` — worker lifecycle management
- `apps/gateway/src/index.ts` — integrate worker startup and shutdown
- `apps/gateway/src/health/worker-health.ts` — worker health check endpoints

## Acceptance Criteria

- `WorkerManager` class starts all workers (EmailAnalysisWorker, AlertWorker) during gateway startup
- Workers connect to Redis using shared queue configuration
- `startWorkers()` method initializes all workers and handles connection errors
- `stopWorkers()` method gracefully shuts down all workers with proper cleanup
- Process signal handlers (SIGTERM, SIGINT) trigger graceful worker shutdown
- Worker health check endpoint `/health/workers` reports worker status and connection state
- Workers automatically reconnect to Redis if connection is lost
- Worker errors logged but don't crash the gateway process
- Gateway startup waits for worker initialization before accepting requests
- All workers process test jobs successfully after startup
- Gateway shutdown completes all in-progress jobs before terminating
- Worker manager handles Redis connection failures gracefully

## Testing Scope

Integration tests for worker startup/shutdown, manual verification of health endpoints.

## Boundaries

**✅ Always do:**
- Follow existing gateway service patterns
- Implement proper graceful shutdown
- Add comprehensive error logging

**⚠️ Ask before doing:**
- Adding worker monitoring beyond basic health checks
- Changing worker configuration or Redis connection handling

**🚫 Never do:**
- Allow worker failures to crash the gateway
- Skip graceful shutdown procedures