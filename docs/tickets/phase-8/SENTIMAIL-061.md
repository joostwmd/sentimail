# SENTIMAIL-061 — Create packages/vault Package

## Goal

Create `@sentimail/vault` package with SecretStore interface, VaultHttpClient implementation, createSecretStore factory, and typed errors. No EnvFallbackStore — Vault is the sole source of secrets.

## Background / Context

- ROADMAP Phase 8.2
- provider_configs stores vault_ref paths; raw secrets never in DB
- Vault KV v2 HTTP API: `/v1/secret/data/{path}`
- Follow package structure from [packages/db](../../../packages/db) or [packages/env](../../../packages/env)

## Tech Stack & Constraints

- Native fetch (no node-vault dependency)
- Vault KV v2: GET returns `data.data`, PUT expects `{ data: { value } }`
- TypeScript, extends @sentimail/typescript-config

## Research Step

Use Context7 to fetch current docs for:
- HashiCorp Vault — KV v2 HTTP API, authentication via token header

## Implementation Plan

### 1. Package Scaffold

1.1. Create `packages/vault/package.json` — name `@sentimail/vault`, no runtime deps
1.2. Create `packages/vault/tsconfig.json` — extends workspace config
1.3. Add to pnpm-workspace.yaml (if not auto-included)
1.4. Add to turbo.json pipelines if needed

### 2. SecretStore Interface

2.1. Create `packages/vault/src/secret-store.ts`:

```typescript
export interface SecretStore {
  get(path: string): Promise<string>;
  put(path: string, value: string): Promise<void>;
  delete(path: string): Promise<void>;
}
```

### 3. Error Classes

3.1. Create `packages/vault/src/errors.ts`:
   - SecretNotFoundError (404)
   - VaultPermissionError (403)
   - VaultConnectionError (network failures)

### 4. VaultHttpClient

4.1. Create `packages/vault/src/vault-client.ts`:
   - Constructor: `{ addr: string; token: string }` (both required)
   - Uses KV v2: mount path `secret`, path format `data/{path}`
   - get(): GET `/v1/secret/data/{path}`, extract `data.data.value` (or nested key)
   - put(): POST with `{ data: { value } }`
   - delete(): DELETE (or POST with method=delete for KV v2)
   - Throws typed errors on 404, 403, network errors

### 5. Factory

5.1. Create `packages/vault/src/create-secret-store.ts`:

```typescript
export function createSecretStore(opts: { addr: string; token: string }): SecretStore {
  return new VaultHttpClient(opts);
}
```

### 6. Barrel Export

6.1. Create `packages/vault/src/index.ts` — export SecretStore, VaultHttpClient, createSecretStore, errors

### 7. Tests

7.1. Create `packages/vault/src/__tests__/vault-client.test.ts`:
   - Mock fetch (msw or vi.stubGlobal)
   - Test get/put/delete happy paths
   - Test 404 → SecretNotFoundError, 403 → VaultPermissionError, network → VaultConnectionError
   - Test createSecretStore returns VaultHttpClient

## Files / Areas to Touch

- `packages/vault/package.json` — new
- `packages/vault/tsconfig.json` — new
- `packages/vault/src/secret-store.ts` — new
- `packages/vault/src/errors.ts` — new
- `packages/vault/src/vault-client.ts` — new
- `packages/vault/src/create-secret-store.ts` — new
- `packages/vault/src/index.ts` — new
- `packages/vault/src/__tests__/vault-client.test.ts` — new

## Acceptance Criteria

- `pnpm build` passes with new package
- Unit tests pass
- Package exports SecretStore, VaultHttpClient, createSecretStore, error classes
- No EnvFallbackStore — Vault only

## Testing Scope

- Unit tests with mocked fetch
- No integration tests against real Vault

## Boundaries

**✅ Always do:** Use native fetch, follow workspace package patterns

**⚠️ Ask before:** Adding dependencies (e.g. node-vault)

**🚫 Never do:** Store secrets in code, add EnvFallbackStore
