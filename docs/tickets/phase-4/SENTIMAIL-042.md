# SENTIMAIL-042 — Architecture Decision: Provider Routing & Client-Gateway Model

## Status

**Decided and implemented** (Phase 4.9). This ADR supersedes the original adapter registration discussion.

## Context

The original framing of this ticket asked: "which process calls `registerAdapter()`?" That was the wrong question. The real architectural decision was about **how external applications send emails through sentimail** and **how the system routes requests to the correct email provider**.

### The deployment model

Sentimail is self-hosted via Docker. The user deploys the full sentimail stack (gateway, dashboard server, worker, web UI, DB) as a standalone service. Separately, the user installs `@sentimail/client` (an npm package) in their own production business application. The client package is the bridge between the business app and the sentimail gateway.

```
┌─────────────────────────────┐         ┌──────────────────────────────────┐
│  User's Production Server   │  HTTP   │  Sentimail (Docker)              │
│                             │────────▶│                                  │
│  const mail = new Sentimail({         │  Gateway (Hono)                  │
│    gatewayUrl: '...',       │         │    ├─ POST /send-mail/:provider  │
│    secret: '...',           │         │    ├─ POST /webhook/:provider    │
│    provider: 'resend'       │         │    └─ auth via shared secret     │
│  })                         │         │                                  │
│                             │         │  @sentimail/providers            │
│  await mail.send({          │         │    routes to correct adapter     │
│    to: ['user@example.com'],│         │                                  │
│    subject: 'Welcome',      │         │  Server (Hono + tRPC)            │
│    html: '<h1>Hi</h1>'     │         │    ├─ Template sync/list         │
│  })                         │         │    ├─ Org/settings management    │
└─────────────────────────────┘         │    └─ Auth (Better Auth)         │
                                        └──────────────────────────────────┘
```

## Decisions

### 1. Unified provider routing replaces runtime adapter registration

**Decision:** Replace the old `registerAdapter()` / `getAdapter()` singleton pattern (the former `packages/email-core`) with a static adapter map at the root of the providers package (`@sentimail/providers`).

**What changed:**
- `packages/email-core/` deleted
- `packages/providers/` root is now the `@sentimail/providers` package
- Adapter map in `router.ts`: `{ resend: resendAdapter }` — static imports, no runtime registration
- Dispatch functions in `dispatch.ts`: `sendEmail(provider, payload, opts)`, `verifyWebhook(provider, ...)`, etc.
- Adding a new provider = new adapter sub-package + one line in the router map

**Why:** Runtime registration was error-prone (forget to call it = runtime failure), required boilerplate in every process, and didn't support multi-provider routing. Static imports are simpler, testable, and the routing key (provider name string) flows naturally from the client request.

### 2. Provider specified in client constructor

**Decision:** The `@sentimail/client` class accepts `provider` in its constructor. The provider name is sent with every request to the gateway (in the request body). The gateway uses it to route to the correct adapter.

```typescript
const mail = new Sentimail({
  gatewayUrl: 'https://sentimail.mycompany.com',
  secret: 'shared-secret',
  provider: 'resend',
});
```

**Why:** Makes the client API explicit about which provider is being used. Enables the same gateway instance to serve requests for multiple providers. The alternative (env var on gateway only) would lock the entire deployment to one provider and require redeployment to switch.

### 3. Per-provider webhook endpoints

**Decision:** Webhook ingestion uses per-provider URL paths: `POST /webhook/resend`, `POST /webhook/sendgrid`, etc. The provider is extracted from the URL path, not the payload.

**Why:** Each provider sends webhooks in different formats. Separate endpoints make routing explicit, allow provider-specific middleware, and match how providers configure webhook URLs in their dashboards.

### 4. Ownership split: gateway vs server

| Concern | Owner | Why |
|---------|-------|-----|
| Sending emails (from external apps) | `apps/gateway` | Receives from `@sentimail/client`, dispatches via `@sentimail/providers` |
| Webhook ingestion | `apps/gateway` | Per-provider endpoints, verification, normalization |
| Key rotation | `apps/gateway` | Fraud detection triggers rotation; gateway owns provider keys |
| Fraud detection + response | `apps/gateway` | Analysis of webhook events, auto-revoke decisions |
| API key management (Vault) | `apps/gateway` | Provider keys live in Vault, managed by gateway |
| Template sync/list | `apps/server` | Dashboard concern, org settings |
| Template UI | `apps/web` → `apps/server` | tRPC, part of dashboard |
| System emails (auth) | `apps/server` | Internal, shouldn't depend on gateway HTTP path |
| Org/settings management | `apps/server` | Dashboard, admin |

**Why:** Gateway and server are separated for independent scaling. The gateway is the "email engine" — everything that touches providers at runtime. The server is the "control plane" — configuration, admin, dashboard data.

### 5. Client package is a thin HTTP client

**Decision:** `@sentimail/client` is a typed HTTP wrapper over the gateway's REST API. It does NOT import `@sentimail/providers`, adapter packages, or any provider SDKs. It only knows how to talk to the gateway.

**Public API:**
- `send(payload: EmailPayload): Promise<SendResult>` — POST to gateway
- No template methods (templates are a server/dashboard concern)
- No key management methods (internal to gateway)

### 6. Gateway authenticates via shared secret

**Decision:** The client sends a shared secret with every request. The gateway validates it. This replaces the earlier plan for per-org API key lookup on every request (which requires Vault to be in the critical path).

**Why:** Simple, fast, no external dependency in the auth path. Per-org API keys can be layered on later if multi-tenant support is needed.

## Implementation Status

| Item | Status |
|------|--------|
| `@sentimail/providers` unified routing package | Done (Phase 4.9) |
| Delete `packages/email-core` | Done |
| Update all consumers (auth, server, gateway) | Done |
| `@sentimail/client` with real `send()` | Next (Phase 5) |
| Gateway `POST /send-mail/:provider` endpoint | Next (Phase 5) |
| Gateway auth middleware | Next (Phase 5) |
| Gateway `POST /webhook/:provider` endpoint | Phase 6 |

## Consequences

- The "Core Architectural Invariant" changes: it's no longer "never import providers in apps". Instead: apps use `@sentimail/providers` for all provider operations. Individual adapter packages are never imported directly in apps.
- `registerAdapter()` no longer exists. No runtime registration step.
- Adding a provider is one import + one map entry in `packages/providers/src/router.ts`, plus the adapter sub-package.
- The phase order in the ROADMAP shifts: Gateway + Client SDK (formerly Phase 7) is promoted to Phase 5 since the entire system depends on the gateway being functional.
