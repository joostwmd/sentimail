# SENTIMAIL-060 — Docker Infrastructure + Env Var Cleanup for Vault

## Goal

Uncomment the Vault service in docker-compose.yml, add required VAULT_ADDR and VAULT_TOKEN to env schemas, and remove RESEND_API_KEY, RESEND_WEBHOOK_SECRET, and SYSTEM_EMAIL_API_KEY from env schemas. Vault becomes the sole source of provider secrets.

## Background / Context

- ROADMAP Phase 8.1
- Vault is commented out in [docker-compose.yml](../../../docker-compose.yml)
- Gateway env: [packages/env/src/gateway.ts](../../../packages/env/src/gateway.ts)
- Server env: [packages/env/src/server.ts](../../../packages/env/src/server.ts)
- Design: No env fallback for provider keys — all secrets live in Vault

## Tech Stack & Constraints

- @t3-oss/env-core with Zod validation
- Docker Compose
- Vault dev mode: VAULT_DEV_ROOT_TOKEN_ID, VAULT_DEV_LISTEN_ADDRESS

## Implementation Plan

### 1. Docker Compose

1.1. Uncomment the Vault service block in docker-compose.yml
1.2. Keep ports exposed for local dev (`8200:8200`), add comment: "Production: remove ports for internal-only access"
1.3. Uncomment `sentimail_vault_data:` in volumes (not used in dev mode, ready for prod)

### 2. Env Vars — Add

2.1. Add to `.env.example`:
   - `VAULT_ADDR=http://localhost:8200`
   - `VAULT_TOKEN=root`
2.2. Add to gateway env schema: `VAULT_ADDR: z.string().url()`, `VAULT_TOKEN: z.string().min(1)` (both required)
2.3. Add to server env schema: same

### 3. Env Vars — Remove

3.1. Remove from gateway: RESEND_API_KEY, RESEND_WEBHOOK_SECRET
3.2. Remove from server: RESEND_API_KEY, SYSTEM_EMAIL_API_KEY
3.3. Remove corresponding entries from .env.example
3.4. Keep SYSTEM_FROM_EMAIL and MAIL_PROVIDER (migrated in Phase 13)

## Files / Areas to Touch

- [docker-compose.yml](../../../docker-compose.yml)
- [.env.example](../../../.env.example)
- [packages/env/src/gateway.ts](../../../packages/env/src/gateway.ts)
- [packages/env/src/server.ts](../../../packages/env/src/server.ts)

## Acceptance Criteria

- `docker compose up` starts Vault alongside Postgres
- `curl http://localhost:8200/v1/sys/health` returns 200 with `"initialized": true`
- Gateway and server require VAULT_ADDR + VAULT_TOKEN to start
- Gateway and server no longer require RESEND_API_KEY, RESEND_WEBHOOK_SECRET, or SYSTEM_EMAIL_API_KEY
- Compile errors from removed env references are expected — fixed in SENTIMAIL-062

## Testing Scope

- Manual: docker compose up, curl Vault health
- pnpm build may fail until SENTIMAIL-062 (expected)

## Boundaries

**✅ Always do:** Follow existing env schema patterns

**⚠️ Ask before:** Changing other env vars

**🚫 Never do:** Remove SYSTEM_FROM_EMAIL or MAIL_PROVIDER (Phase 13)
