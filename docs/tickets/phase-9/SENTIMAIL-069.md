# SENTIMAIL-069 — Redis Configuration and BullMQ Setup

## Goal

Enable Redis in docker-compose and add BullMQ dependencies to support email queue system infrastructure.

## Background / Context

- Redis is currently commented out in `docker-compose.yml` for Phase 10
- Need Redis connection configuration for BullMQ queues
- Follow existing patterns from PostgreSQL and Vault services in docker-compose
- Prepare foundation for queue-based email processing

## Tech Stack & Constraints

- Docker Compose for Redis service
- BullMQ and ioredis for queue management
- Environment variable configuration
- Health checks for service reliability

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- BullMQ — installation and basic queue setup
- Redis — Docker configuration and connection options

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `docker-compose.yml` — uncomment and configure Redis service
- `packages/shared-types/package.json` — add BullMQ and ioredis dependencies
- `packages/shared-types/src/queue-config.ts` — new Redis connection configuration

## Acceptance Criteria

- Redis service uncommented in docker-compose.yml with image `redis:7-alpine`
- Redis service exposes port 6379 with health check using `redis-cli ping`
- Redis service has persistent volume `sentimail_redis_data:/data`
- Redis service includes restart policy `unless-stopped`
- BullMQ and ioredis dependencies added to shared-types package.json
- `QueueConfig` interface defines Redis connection options (host, port, password)
- `createQueueConfig()` function reads from environment variables (REDIS_HOST, REDIS_PORT, REDIS_PASSWORD)
- `docker-compose up redis` starts Redis successfully
- Redis health check passes within 30 seconds
- `pnpm build` succeeds from workspace root

## Testing Scope

Manual verification - start Redis service and verify connection.

## Boundaries

**✅ Always do:**
- Follow existing docker-compose service patterns
- Use environment variables for configuration
- Add proper health checks and restart policies

**⚠️ Ask before doing:**
- Adding Redis configuration options beyond basic connection
- Modifying existing docker-compose services

**🚫 Never do:**
- Hardcode Redis credentials in configuration files
- Remove existing docker-compose volume configurations