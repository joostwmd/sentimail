Sentimail — Project Roadmap
Project Overview
Vision: A secure, provider-agnostic email gateway that protects outbound email infrastructure through centralised validation, anomaly detection, automated key management, and full audit visibility.

Stack:

Frontend: React + Vite + Shadcn UI + Tailwind
Backend: Hono + tRPC
Database: PostgreSQL + Drizzle ORM
Auth: Better Auth (with organisation plugin)
Queue: BullMQ + Redis
Email: Resend (via adapter layer — provider-agnostic from day one)
Secrets: HashiCorp Vault
Monorepo: Turborepo + pnpm workspaces
Current Phase: Phase 5 — Gateway + Client SDK (next: implement gateway endpoints and client send())
Last Updated: March 2026

Monorepo Structure
apps/
web/ → React dashboard (Vite + Shadcn + Tailwind)
server/ → Hono + tRPC (auth, templates, settings, system emails)
gateway/ → Hono standalone (email sending proxy, webhooks, fraud detection)
worker/ → BullMQ worker (dequeues + sends via @sentimail/providers)

packages/
shared-types/ → All shared interfaces and types
providers/ → @sentimail/providers: unified routing layer + adapter sub-packages
resend/ → @sentimail/providers-resend: Resend adapter implementation
db/ → Drizzle schema + migrations
queue/ → BullMQ queue definition
vault/ → SecretStore interface + Vault HTTP client
sentimail-client/ → @sentimail/client: npm package for external business apps
typescript-config/ → Shared tsconfig base

Architecture: Client → Gateway → Providers
Sentimail is self-hosted via Docker. External business applications install `@sentimail/client` from npm and send emails through the gateway. The gateway routes requests to the correct email provider via `@sentimail/providers`.

```
User's Business App                    Sentimail (Docker)
─────────────────                      ──────────────────
@sentimail/client     ── HTTP ──►      apps/gateway
  .send(payload)                         POST /send-mail/:provider
                                         POST /webhook/:provider
                                         @sentimail/providers → adapter → Provider API

                                       apps/server
                                         Template management (tRPC)
                                         Auth + org management
                                         System emails (direct via @sentimail/providers)
```

Core Architectural Invariant
Apps use `@sentimail/providers` for all provider operations. Individual adapter sub-packages (e.g. `@sentimail/providers-resend`) are never imported directly in apps — only `@sentimail/providers` is, which routes by provider name string.

Provider Routing Model
The `@sentimail/providers` package contains a static adapter map (`{ resend: resendAdapter }`). All dispatch functions take a `provider: string` as their first argument and route to the correct adapter. No runtime registration step is needed — adapters are resolved at import time.

Adding a new provider:

1. Create `packages/providers/{name}/` with a new ProviderAdapter implementation
2. Add one import + one map entry in `packages/providers/src/router.ts`
3. Zero changes to gateway, server, client SDK, or other adapters

Ownership Split
| Concern | Owner | Notes |
|---------|-------|-------|
| Sending emails (from external apps) | apps/gateway | Receives from @sentimail/client, dispatches via @sentimail/providers |
| Webhook ingestion | apps/gateway | Per-provider endpoints (`/webhook/:provider`) |
| Key rotation + fraud detection | apps/gateway | Owns provider keys, triggers rotation on fraud |
| Template sync/list | apps/server | Dashboard concern, org-scoped |
| Auth + org management | apps/server | Better Auth, invite-only signup |
| System emails (auth verification etc.) | apps/server | Direct via @sentimail/providers, not through gateway |

Agent Instructions
When working on this project, Cursor Agent must:

Check current phase first — only implement deliverables for the active phase. Do not build ahead.
Use @sentimail/providers for all email operations — never import adapter sub-packages directly in apps.
Never store raw secrets in the database — secrets live in Vault. DB stores only the vault_ref path string.
Use Context7 before implementing any task involving: drizzle-orm, better-auth, bullmq, resend, hono, @trpc/server, vitest, svix.
Plan before coding — produce a numbered implementation plan per ticket, wait for approval before writing code.
One task at a time — do not bundle multiple tasks into a single implementation session.
Run pnpm test after every task — do not mark a task complete if tests fail.
Run pnpm build after structural changes — catch type errors across package boundaries early.
Permission Tiers
Table

Tier Rule
✅ Always Follow naming conventions, run tests, use shared types, stay in listed files
⚠️ Ask first Add new dependencies, change DB schema, add env vars, create unlisted files
🚫 Never Import adapter sub-packages directly in apps, store secrets in DB, skip migrations, edit CI config
Phase Overview
Table

Phase Name Status What Gets Built
0 Shared Types Done All TypeScript interfaces every package depends on
1 Provider Registry Done (superseded by 4.9) Original email-core registry + dispatch service
2 Resend Adapter Done First concrete ProviderAdapter implementation
3 Turborepo Scaffold Done Monorepo structure, apps, tooling, Docker base
4 Auth & Organisations Done Better Auth + org plugin + invite-only signup
4.8 Package scaffold Done @sentimail/client scaffold + local dev flows
4.9 Provider Routing Done Unified @sentimail/providers package (replaces email-core)
5 Gateway + Client SDK Active POST /send-mail/:provider + @sentimail/client send()
6 Webhook Listener — Per-provider webhook endpoints on gateway
7 Template Management — Sync, store, and activate provider templates (server)
8 Hashi Vault + Provider Config — Secret storage, SecretStore interface, provider config UI
9 Monitoring Analysis — Cross-reference analysis, verdicts, email audit UI (deferred)
10 Fraud Response — Auto-revoke, alert emails, fraud config UI, key rotation
11 BullMQ Queue — Async job queue, worker process, job status endpoint
12 Docker & Smoke Test — Full compose stack + end-to-end smoke test
13 System Readiness & Onboarding — Operational status endpoint, setup wizard, migrate SYSTEM_FROM_EMAIL to provider_configs
Phase 0 — Shared Types & Provider Contract ✅
No UI. No DB. Pure TypeScript. Do it first, touch it rarely.

0.1 — Create packages/shared-types: init package, tsconfig.json, no runtime deps, export barrel from index.ts

0.2 — Define EmailPayload

ts

Copy
interface EmailPayload {
from: string
to: string[]
subject?: string
html?: string
text?: string
templateId?: string
templateData?: Record<string, unknown>
metadata?: Record<string, string>
replyTo?: string
cc?: string[]
bcc?: string[]
}
0.3 — Define SendResult

ts

Copy
interface SendResult {
ok: boolean
providerMessageId?: string
statusCode?: number
error?: string
}
0.4 — Define ProviderCapabilities

ts

Copy
interface ProviderCapabilities {
supportsTemplates: boolean
supportsTemplateSend: boolean
supportsHtmlSend: boolean
supportsWebhookVerification: boolean
supportsApiKeyManagement: boolean
supportsListTemplates: boolean
}
0.5 — Define NormalizedWebhookEvent

ts

Copy
interface NormalizedWebhookEvent {
type: 'email.sent' | 'email.delivered' | 'email.bounced'
| 'email.complained' | 'email.opened' | 'email.clicked' | string
provider: string
providerEventId: string
timestamp: string
payload: {
emailId?: string
templateId?: string
from?: string
to?: string[]
subject?: string
metadata?: Record<string, string>
clickedLink?: string
}
raw: unknown
}
0.6 — Define NormalizedTemplate

ts

Copy
interface NormalizedTemplate {
providerTemplateId: string
name: string
alias?: string
createdAt: string
}
0.7 — Define ProviderAdapter

ts

Copy
interface ProviderAdapter {
readonly id: string
readonly capabilities: ProviderCapabilities
send(payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>
verifyAndNormalizeWebhook(
rawBody: string,
headers: Record<string, string>,
webhookSecret: string
): Promise<NormalizedWebhookEvent>
listTemplates?(opts: { apiKey: string }): Promise<NormalizedTemplate[]>
createApiKey?(name: string, permission: 'full_access' | 'sending_access'): Promise<{ id: string; secret: string }>
deleteApiKey?(keyId: string, opts: { apiKey: string }): Promise<void>
}
0.8 — Define AnalysisResult

ts

Copy
interface AnalysisResult {
passedGatewayCheck: boolean
passedTemplateCheck: boolean
passedLinkCheck: boolean
suspiciousLinks: string[]
verdict: 'clean' | 'suspicious' | 'fraudulent'
}
0.9 — Define EmailJobData

ts

Copy
interface EmailJobData {
orgId: string
provider: string
dedupeKey: string
requestId: string
payload: EmailPayload
}
0.10 — Define typed error classes: CapabilityNotSupported, WebhookVerificationError, ProviderAuthError, ProviderRateLimitError, ProviderServerError, ApiKeyDeleteError

These are thrown by adapters and caught by the gateway for mapping to HTTP response codes.

Phase 1 — Provider Registry & Core Service ✅ (superseded by Phase 4.9)
Original design: single adapter registered at runtime via `registerAdapter()`. This was replaced by the static adapter map in `@sentimail/providers` (Phase 4.9). The dispatch functions (sendEmail, verifyWebhook, listTemplates, createApiKey, deleteApiKey) with capability checking were preserved in the new package.

Phase 2 — Resend Adapter ✅
All Resend SDK calls live here and nowhere else.

2.1 — Create packages/providers/resend: init, install resend SDK, depends on shared-types only

2.2 — Declare capabilities (all true for Resend)

2.3 — Implement send(): map EmailPayload → Resend request, map response → SendResult, map error codes to typed errors

2.4 — Implement verifyAndNormalizeWebhook(): use svix to verify signature, map Resend fields → NormalizedWebhookEvent, throw WebhookVerificationError on bad signature

2.5 — Implement listTemplates(): paginate resend.templates.list(), map → NormalizedTemplate[]

2.6 — Implement createApiKey(): call resend.apiKeys.create(), return { id, secret }

2.7 — Implement deleteApiKey(): call resend.apiKeys.delete(), throw ApiKeyDeleteError on failure

2.8 — Export resendAdapter as named export

2.9 — Contract tests using msw: happy path sends, 401/429/5xx, webhook valid/invalid signature, template pagination, key create/delete. No real Resend account needed.

Phase 3 — Turborepo Scaffold ✅
3.1 — Init Turborepo: pnpm-workspace.yaml, turbo.json with build/dev/lint/test pipelines

3.2 — apps/web: Vite + React + TypeScript + Shadcn UI + Tailwind

3.3 — apps/server: Hono + tRPC. Mount Better Auth handler. System emails via @sentimail/providers.

3.4 — apps/gateway: Hono standalone. Depends on @sentimail/providers. Routes email requests to correct adapter by provider name.

3.5 — apps/worker: standalone Node process. Depends on @sentimail/providers and queue only.

3.6 — packages/typescript-config: shared tsconfig.base.json. All apps extend it.

3.7 — packages/db: drizzle-orm + postgres, drizzle.config.ts, scripts: db:generate, db:migrate, db:studio

3.8 — docker-compose.yml: postgres only at this stage. Verify DB connection.

3.9 — Hookdeck dev tooling: dev:webhook script, document tunnel URL in README.md

Phase 4 — Auth & Organisations ✅
4.1 — Install better-auth in apps/server. Email + password provider. Mount on Hono: app.on(['GET','POST'], '/api/auth/\*\*', ...)

4.2 — Run npx better-auth generate → emit Drizzle schema → add to packages/db/schema → migrate

4.3 — Enable organization() plugin → re-run schema generation → migrate

4.4 — Add provider_configs table: org_id, provider (text, not enum), webhook_secret_ref, api_key_ref, default_from, is_active

4.5 — Domain restriction: ALLOWED_EMAIL_DOMAIN env var, Better Auth before hook on signUp, return 403 on mismatch

4.6 — Auto org creation on API start: if no org exists, create from ORG_NAME env var. First user auto-assigned admin.

4.7 — Auth client in apps/web: src/lib/auth-client.ts, sign-in/sign-up pages, auth guard on all routes

Phase 4.8 — Package scaffold & local development ✅
Create packages/sentimail-client (or equivalent publishable package) with TypeScript npm support and local development flows. Enables shipping @sentimail/client as a standalone package consumers can install.

4.8.1 — Create packages/sentimail-client: init package, tsconfig extending workspace config, package.json with name, version, main/module/types exports, publishConfig if targeting npm

4.8.2 — Add build tooling: tsdown or tsc, build script producing dist/, ensure pnpm build from root includes the package. Export barrel from index.ts (placeholder types/shape for now)

4.8.3 — Document local development flow: workspace:\* dependencies for internal consumers, pnpm build from monorepo root, pnpm link or npm pack for external testing. Add to README or CONTRIBUTING.

4.8.4 — Verify: pnpm build succeeds, package can be consumed via workspace:\* from apps/gateway or apps/web

Phase 4.9 — Unified Provider Routing ✅
Replace runtime `registerAdapter()` pattern with static adapter map in `@sentimail/providers`. See SENTIMAIL-042 (ADR) for full rationale.

4.9.1 — Create `packages/providers/package.json` as `@sentimail/providers` at the providers root, coexisting with adapter sub-packages (e.g. `resend/`)

4.9.2 — Create `router.ts`: static adapter map (`{ resend: resendAdapter }`), `getAdapter(provider)`, `getSupportedProviders()`

4.9.3 — Create `dispatch.ts`: thin capability-checked dispatch functions — `sendEmail(provider, payload, opts)`, `verifyWebhook(provider, ...)`, `listTemplates(provider, ...)`, `createApiKey(provider, ...)`, `deleteApiKey(provider, ...)`

4.9.4 — Create `index.ts` barrel: export dispatch functions, router, type re-exports, error classes

4.9.5 — Update consumers: `packages/auth/system-email` → import from `@sentimail/providers`; `apps/server` → remove `registerAdapter()` call; `apps/gateway` → depend on `@sentimail/providers`

4.9.6 — Delete `packages/email-core/` entirely

4.9.7 — Verify: `pnpm build` passes, `pnpm test` passes (17 new tests in @sentimail/providers)

Phase 5 — Gateway + Client SDK
The gateway is the core email infrastructure endpoint. External business apps use `@sentimail/client` to send emails through it. This phase makes the gateway functional and the client package usable.

5.1 — `@sentimail/client`: flesh out SentimailClient class. Constructor accepts `{ gatewayUrl: string, secret: string, provider: string }`. Stores config, constructs per-provider URLs.

5.2 — `SentimailClient.send(payload: EmailPayload)`: POST to `{gatewayUrl}/send-mail/{provider}` with payload in body, secret in header. Returns `SendResult`. Throws typed errors on failure.

5.3 — Gateway auth middleware: validate shared secret from request header against `GATEWAY_SECRET` env var. Return 401 on mismatch.

5.4 — `POST /send-mail/:provider` in apps/gateway: extract provider from URL param, parse payload from body, look up API key (from env initially, Vault later), call `sendEmail(provider, payload, { apiKey })` via `@sentimail/providers`. Return SendResult as JSON.

5.5 — Error mapping middleware: ProviderAuthError → 401, ProviderRateLimitError → 429, CapabilityNotSupported → 422, ProviderServerError → 502. No provider-specific language in responses.

5.6 — Add sent_emails table: id, org_id, provider, provider_message_id, from, to (text), subject, template_id, sent_via_gateway (bool), raw_provider_response (jsonb), sent_at. Include `is_system: boolean` for emails sent from SYSTEM_FROM_EMAIL.

5.7 — Log every successful gateway send to sent_emails

5.8 — Dev script: scripts/send-via-gateway.ts using SentimailClient — verify full round-trip locally

Phase 6 — Webhook Listener
Per-provider webhook endpoints on the gateway. Receives delivery notifications from providers, verifies signatures, normalizes events, stores for analysis.

6.1 — `POST /wh/:provider` in apps/gateway. Read raw body as text — never parse before verification. Extract provider from URL param.

6.2 — Look up webhookSecret from provider_configs (or env) by provider. Call `verifyWebhook(provider, rawBody, headers, webhookSecret)` via `@sentimail/providers`. Return 400 on invalid signature.

6.3 — Add webhook_events table: id, org_id, provider, event_type, provider_event_id, normalized_payload (jsonb), analysis_result (jsonb), raw_payload (jsonb), raw_headers (jsonb), received_at

6.4 — Insert NormalizedWebhookEvent into webhook_events after verification. Never store provider-specific shape in normalized_payload.

6.5 — Test with Hookdeck: register tunnel URL in Resend dashboard, send test email, verify row appears with correct normalized shape.

Phase 7 — Template Management
Templates are a server/dashboard concern. The server syncs templates from the provider and exposes them via tRPC for the dashboard UI.

7.1 — Add templates table: id, org_id, provider (text), provider_template_id, name, alias, is_active, created_at, updated_at

7.2 — tRPC templates.sync: look up active provider_configs, call `listTemplates(provider, { apiKey })` via `@sentimail/providers`, upsert into templates scoped to (org_id, provider, provider_template_id). missing templates should be added, when a template was delete in the provider, they should be automatically deleted.

7.3 — tRPC templates.list (filterable by provider) and templates.setActive

7.4 — /templates UI: table with name, alias, provider badge, active toggle, last synced.

7.5 - each template should have a test button, where the system automatically sends the template via the gateway server

Phase 8 — Hashi Vault + Provider Config UI
Secrets live in Vault; the database stores only vault_ref paths. This phase adds the Vault infrastructure and a dashboard UI for configuring providers (API keys, webhook secrets, default_from, is_active).

8.1 — Add vault service to docker-compose.yml (dev mode). Add VAULT_ADDR, VAULT_TOKEN to .env.example.

8.2 — packages/vault: SecretStore interface + Vault HTTP implementation

```ts
interface SecretStore {
  get(path: string): Promise<string>
  put(path: string, value: string): Promise<void>
  delete(path: string): Promise<void>
}
```

8.3 — Gateway/server: read API key from Vault using provider_configs.api_key_ref when sending. Read webhook secret from Vault for webhook verification. Fall back to env vars if vault_ref is null (backwards compatibility during migration).

8.4 — tRPC providerConfig.list, providerConfig.upsert, providerConfig.remove. Upsert writes secrets to Vault at sentimail/{org_id}/{provider}/api_key and sentimail/{org_id}/{provider}/webhook_secret, stores vault_ref in provider_configs.

8.5 — /settings/providers UI: list provider configs, add/edit provider (provider name, default_from, is_active), configure API key (write to Vault, store ref), configure webhook secret (write to Vault, store ref). Mask secret values in UI.

Phase 9 — Monitoring Analysis
9.1 — Add allowed_link_domains table. tRPC: allowedDomains.list/add/remove

9.2 — Analysis service (triggered on each stored NormalizedWebhookEvent): Skip passedGatewayCheck and passedTemplateCheck when sent_emails.is_system = true or from = SYSTEM_FROM_EMAIL. Otherwise:

payload.emailId → look up sent_emails.provider_message_id — flag if missing or sent_via_gateway: false
payload.templateId → check against active templates
Parse HTML links from raw_provider_response → check domains against allowed_link_domains
Produce AnalysisResult, write to webhook_events.analysis_result
9.3 — /settings/domains UI: list, add, remove allowed domains

9.4 — /emails UI: table with from, to, subject, provider badge, sent_at, gateway check, verdict badge. Filter by provider, verdict, date range.

9.5 — Email detail sheet (Shadcn Sheet): analysis breakdown, sandboxed HTML preview

Phase 10 — Fraud Response Config
Requires Phase 8 (Vault) for secret storage. Multi-key support and key rotation for fraud response.

10.1 — Add fraud_config table: org_id, alert_emails (text), warn_recipient (bool), warning_template_id, auto_revoke_key (bool)

10.2 — Add api_keys table: id, org_id, provider (text), provider_key_id, key_name, permission, vault_ref (text), is_active, created_at, revoked_at

10.3 — Fraud response service (triggered on verdict: 'fraudulent'):

Alert email → `sendEmail(provider, ...)` via `@sentimail/providers` to alert_emails
If warn_recipient → send warning via warning_template_id
If auto_revoke_key → `deleteApiKey(provider, ...)` via `@sentimail/providers` → secretStore.delete() → mark revoked in DB
10.4 — /settings/fraud UI: alert emails, warn recipient toggle, warning template select, auto-revoke toggle

10.5 — /settings/api-keys UI: list with provider badge + status, create (→ Vault → DB), revoke button

10.6 — Migrate API key storage for multi-key: write to Vault at sentimail/{provider}/keys/{id}, store vault_ref in api_keys. Worker reads from Vault before each send.

10.7 — Auto-rotation flow on fraud + auto_revoke_key: delete old key at provider + Vault → create new key at provider → write to Vault → update DB → resume queue (when BullMQ is active)

Phase 11 — BullMQ Queue
11.1 — Add redis to docker-compose.yml, add REDIS_URL to .env.example

11.2 — packages/queue: install bullmq, export emailQueue, import EmailJobData from shared-types

11.3 — Gateway: replace direct `sendEmail()` call with emailQueue.add('send-email', jobData). Return { status: 'queued', jobId }.

11.4 — apps/worker: pull from emailQueue, call `sendEmail(provider, payload, { apiKey })` via `@sentimail/providers`, on success update sent_emails, on failure rethrow

11.5 — GET /emails/job/:jobId/status: returns { status: 'queued' | 'completed' | 'failed', result?, error? }

11.6 — apiKeys.revoke → emailQueue.pause(). New key activated → emailQueue.resume().

Phase 12 — Docker & Smoke Test
12.1 — Full docker-compose.yml: postgres, redis, vault, server, gateway, worker, web. All env vars wired.

12.2 — scripts/smoke-test.ts:

Sign up user
Send email via SentimailClient → gateway → provider
Assert sent_emails row created
Replay provider webhook via Hookdeck
Assert webhook_events row with correct normalized shape
Assert analysis_result populated
12.3 — CONTRIBUTING.md: checklist for adding a second provider:

Create packages/providers/{name}
Implement ProviderAdapter interface
Write contract tests
Add one import + one map entry in packages/providers/src/router.ts
Add one provider_configs row for the org
Zero changes to gateway, server, client SDK, or other adapters

Phase 13 — System Readiness & Onboarding
Removes remaining env-var dependency for email configuration. System becomes fully UI-configurable after initial Docker setup.

13.1 — System readiness endpoint: GET /api/status returns operational state — is Vault reachable, is a provider configured, are system emails working

13.2 — Onboarding wizard UI: first-run setup flow that guides the admin through: configure provider (API key, webhook secret, default_from), send test email, verify webhook

13.3 — Migrate SYSTEM_FROM_EMAIL from env var to provider_configs.default_from — system emails read from the active provider config instead of env

13.4 — Migrate MAIL_PROVIDER from env var to provider_configs — system email provider determined by active config, not hardcoded

Quality Gates
Before moving from one phase to the next:

pnpm build passes across all packages
pnpm test passes with no failures
No TypeScript errors
Core architectural invariant not violated (no direct adapter sub-package imports in apps/)
DB migrations run cleanly on a fresh schema
New env vars documented in .env.example
