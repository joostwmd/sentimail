# SENTIMAIL-059 — Add System Readiness & Onboarding Phase to ROADMAP

## Goal

Add a new phase (Phase 13) to ROADMAP.md for system readiness and onboarding. This phase removes the remaining env-var dependency for email configuration, making the system fully UI-configurable after initial Docker setup.

## Background / Context

- ROADMAP Phase 8 moves provider secrets to Vault; SYSTEM_FROM_EMAIL and MAIL_PROVIDER remain as env vars
- Phase 13 (System Readiness & Onboarding) completes the migration
- User requested: "onboarding flow with status if system is operational and which steps missing" (TODO-after-build.md)

## Implementation Plan

1. Add Phase 13 row to the Phase Overview table in ROADMAP.md
2. Add full Phase 13 section with numbered tickets (13.1–13.4) before Quality Gates

## Files / Areas to Touch

- [ROADMAP.md](../../ROADMAP.md) — add Phase 13 to overview table and detailed section

## Acceptance Criteria

- Phase Overview table includes: `13 System Readiness & Onboarding — Operational status endpoint, setup wizard, migrate SYSTEM_FROM_EMAIL to provider_configs`
- Phase 13 section includes:
  - 13.1 — System readiness endpoint: GET /api/status returns operational state (Vault reachable, provider configured, system emails working)
  - 13.2 — Onboarding wizard UI: first-run setup flow (configure provider, send test email, verify webhook)
  - 13.3 — Migrate SYSTEM_FROM_EMAIL from env var to provider_configs.default_from
  - 13.4 — Migrate MAIL_PROVIDER from env var to provider_configs

## Testing Scope

- Documentation only; no code changes

## Boundaries

**✅ Always do:** Follow existing ROADMAP phase format

**🚫 Never do:** Implement any of the Phase 13 features (separate tickets)
