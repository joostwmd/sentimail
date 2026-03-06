# SENTIMAIL-063 — tRPC providerConfig Router

## Goal

Add tRPC providerConfig router with list, upsert, and remove procedures. Upsert writes secrets to Vault at `sentimail/{orgId}/{provider}/api_key` and `sentimail/{orgId}/{provider}/webhook_secret`, stores vault_ref in provider_configs. List redacts secrets (hasApiKey, hasWebhookSecret). Remove deletes from Vault and DB.

## Background / Context

- Depends on SENTIMAIL-061 (vault package), SENTIMAIL-062 (Vault integration)
- provider_configs table: [packages/db/src/schema/provider-configs.ts](../../../packages/db/src/schema/provider-configs.ts)
- resolveOrgId pattern: [packages/api/src/routers/templates.ts](../../../packages/api/src/routers/templates.ts) lines 45-64
- Router mount: [packages/api/src/routers/index.ts](../../../packages/api/src/routers/index.ts)

## Implementation Plan

### 1. providerConfig.list

1.1. protectedProcedure, no input
1.2. resolveOrgId from session
1.3. Select provider_configs for org
1.4. Return rows with hasApiKey: !!apiKeyRef, hasWebhookSecret: !!webhookSecretRef (do not return refs)

### 2. providerConfig.upsert

2.1. Input: `{ provider: string, defaultFrom?: string, isActive?: boolean, apiKey?: string, webhookSecret?: string }`
2.2. resolveOrgId
2.3. If apiKey provided: secretStore.put(`sentimail/${orgId}/${provider}/api_key`, apiKey), store path in api_key_ref
2.4. If webhookSecret provided: secretStore.put(`sentimail/${orgId}/${provider}/webhook_secret`, webhookSecret), store path in webhook_secret_ref
2.5. Upsert provider_configs (ON CONFLICT org_id, provider) with defaultFrom, isActive, refs
2.6. On Vault error: throw INTERNAL_SERVER_ERROR with clear message

### 3. providerConfig.remove

3.1. Input: `{ provider: string }`
3.2. resolveOrgId
3.3. Fetch existing config; if apiKeyRef exists, secretStore.delete(apiKeyRef); if webhookSecretRef exists, secretStore.delete(webhookSecretRef)
3.4. Delete provider_configs row

### 4. Register Router

4.1. Add providerConfigRouter to appRouter in index.ts

## Files / Areas to Touch

- `packages/api/src/routers/provider-config.ts` — new
- `packages/api/src/routers/index.ts` — mount providerConfig

## Acceptance Criteria

- providerConfig.list returns configs with hasApiKey, hasWebhookSecret; never exposes refs or raw secrets
- providerConfig.upsert writes secrets to Vault, stores refs in DB
- providerConfig.remove deletes from Vault and DB
- All procedures use protectedProcedure
- pnpm build and pnpm test pass

## Testing Scope

- Unit tests with mocked secretStore and db
- Test upsert → list returns hasApiKey/hasWebhookSecret true
- Test remove cleans up

## Boundaries

**✅ Always do:** Reuse resolveOrgId, redact secrets in list

**⚠️ Ask before:** Changing provider_configs schema

**🚫 Never do:** Return apiKeyRef or webhookSecretRef to client, store raw secrets in DB
