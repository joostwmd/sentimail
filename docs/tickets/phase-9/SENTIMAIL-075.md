# SENTIMAIL-075 — Bull Board Integration

## Goal

Integrate Bull Board monitoring UI into the gateway app with authentication to provide queue monitoring and management capabilities.

## Background / Context

- Depends on SENTIMAIL-070 (email queue core) and all queue workers
- Based on Bull Board integration design from `docs/EMAIL_MONITORING_SYSTEM_DESIGN.md`
- Follow Hono integration patterns from existing gateway routes
- Secure admin interface with basic authentication

## Tech Stack & Constraints

- @bull-board/hono adapter for Hono integration
- @bull-board/api for core Bull Board functionality
- Basic authentication for admin access
- Environment-based configuration

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:
- @bull-board/hono — Hono adapter setup and configuration
- @bull-board/api — queue registration and management

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

Produce detailed step-by-step implementation plan before coding.

## Files / Areas to Touch

- `apps/gateway/package.json` — add Bull Board dependencies
- `apps/gateway/src/bull-board.ts` — Bull Board setup and configuration
- `apps/gateway/src/index.ts` — integrate Bull Board routes
- `apps/gateway/.env` — add Bull Board configuration variables

## Acceptance Criteria

- Bull Board packages (@bull-board/api, @bull-board/hono) added to gateway dependencies
- `setupBullBoard()` function creates HonoAdapter with base path '/admin/queues'
- Function registers all queues: email-resend, email-analysis, alert-processing, api-key-rotation
- Basic authentication middleware protects '/admin/*' routes using BULL_BOARD_USERNAME and BULL_BOARD_PASSWORD
- Bull Board routes mounted at '/admin/queues' in gateway app
- Bull Board UI accessible at http://localhost:3002/admin/queues with authentication
- Environment variables BULL_BOARD_ENABLED, BULL_BOARD_USERNAME, BULL_BOARD_PASSWORD control access
- Bull Board only enabled when BULL_BOARD_ENABLED=true
- Queue statistics visible in Bull Board UI (waiting, active, completed, failed jobs)
- Job details and retry functionality work correctly in UI
- Gateway starts successfully with Bull Board integration
- No impact on existing gateway routes or webhook processing

## Testing Scope

Manual verification - access Bull Board UI and verify queue monitoring functionality.

## Boundaries

**✅ Always do:**
- Use environment variables for all configuration
- Protect admin routes with authentication
- Follow existing gateway route patterns

**⚠️ Ask before doing:**
- Adding custom Bull Board styling or themes
- Exposing Bull Board on different ports or paths

**🚫 Never do:**
- Expose Bull Board without authentication in any environment
- Hardcode credentials in configuration files