# SENTIMAIL-062 — Integrate Vault into Gateway, Server, and System Emails

## Goal

Replace all hardcoded env.RESEND_API_KEY, env.RESEND_WEBHOOK_SECRET, and env.SYSTEM_EMAIL_API_KEY with Vault-backed resolution via provider_configs. No env fallback — if not configured, operations fail clearly. System emails gracefully degrade (return false, console-log fallback).

## Background / Context

- Depends on SENTIMAIL-060 (env cleanup), SENTIMAIL-061 (vault package)
- Gateway send-mail: [apps/gateway/src/trpc/routers/send-mail.ts](../../../apps/gateway/src/trpc/routers/send-mail.ts)
- Gateway webhook: [apps/gateway/src/routes/webhook.ts](../../../apps/gateway/src/routes/webhook.ts)
- Templates resolveApiKey: [packages/api/src/routers/templates.ts](../../../packages/api/src/routers/templates.ts)
- System email: [packages/auth/src/system-email.ts](../../../packages/auth/src/system-email.ts)
- Org resolution pattern: [webhook.ts](../../../apps/gateway/src/routes/webhook.ts) lines 33-36 (single org lookup)

## Implementation Plan

### 1. Gateway: SecretStore Singleton

1.1. Instantiate at gateway startup: `createSecretStore({ addr: env.VAULT_ADDR, token: env.VAULT_TOKEN })`
1.2. Pass to routers/routes via context or module-level export

### 2. Gateway: send-mail.ts

2.1. Resolve org from DB (single org lookup, same as webhook.ts)
2.2. Look up provider_configs for (orgId, provider) where isActive = true
2.3. If config exists and apiKeyRef set: `secretStore.get(config.apiKeyRef)`
2.4. If no config or no apiKeyRef: return 422 "Provider not configured"
2.5. Set orgId on sentEmails insert (currently null)
2.6. Remove env.RESEND_API_KEY references

### 3. Gateway: webhook.ts

3.1. Already resolves org
3.2. Look up provider_configs for (orgId, provider) where isActive = true
3.3. If config exists and webhookSecretRef set: `secretStore.get(config.webhookSecretRef)`
3.4. If no config or no ref: return 400 "Webhook not configured for provider"
3.5. Remove env.RESEND_WEBHOOK_SECRET references

### 4. Server: templates.ts

4.1. Rewrite resolveApiKey to async: `async function resolveApiKey(provider, config, secretStore)`
4.2. If config.apiKeyRef set: read from Vault via secretStore.get(config.apiKeyRef)
4.3. If not set: throw TRPCError "API key not configured for provider"
4.4. Remove env fallback (RESEND_API_KEY ?? SYSTEM_EMAIL_API_KEY)
4.5. Pass secretStore into resolveApiKey (from tRPC context or server singleton)

### 5. Server: system-email.ts

5.1. Import db, providerConfig, createSecretStore (or receive SecretStore)
5.2. Look up single org from DB (same pattern as gateway)
5.3. Look up provider_configs for (orgId, SYSTEM_PROVIDER) where isActive = true
5.4. If config exists and apiKeyRef set: read from Vault, send email
5.5. If not configured: log warning, return false (graceful degradation)
6. Read from from config.defaultFrom ?? env.SYSTEM_FROM_EMAIL
5.6. Remove env.SYSTEM_EMAIL_API_KEY reference

### 6. Server: SecretStore in Context

6.1. Instantiate at server startup, add to tRPC context or module singleton
6.2. Templates router receives secretStore; system-email imports or receives it

## Files / Areas to Touch

- `apps/gateway/src/trpc/routers/send-mail.ts`
- `apps/gateway/src/routes/webhook.ts`
- `apps/gateway/src/index.ts` (or main) — instantiate SecretStore
- `packages/api/src/routers/templates.ts`
- `packages/auth/src/system-email.ts`
- Server entry point — instantiate SecretStore, pass to API/tRPC

## Acceptance Criteria

- Gateway sends emails using API key from Vault; returns 422 when provider not configured
- Gateway verifies webhooks using secret from Vault; returns 400 when not configured
- Templates router reads API key from Vault; throws when not configured
- System emails read API key from Vault; return false when not configured (graceful)
- No remaining references to env.RESEND_API_KEY, env.RESEND_WEBHOOK_SECRET, env.SYSTEM_EMAIL_API_KEY
- orgId populated on sent_emails rows
- pnpm build and pnpm test pass

## Testing Scope

- Unit tests for resolveApiKey with mocked secretStore
- Manual: configure provider in DB + Vault, verify send and webhook work

## Boundaries

**✅ Always do:** Follow org resolution pattern from webhook.ts

**⚠️ Ask before:** Changing tRPC context shape

**🚫 Never do:** Add env fallback for provider keys
