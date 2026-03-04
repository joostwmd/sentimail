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
Current Phase: Phase 4.8 — Package scaffold & local dev (next: adapter handling discussion)
Last Updated: March 2026

Monorepo Structure
apps/
  web/        → React dashboard (Vite + Shadcn + Tailwind)
  api/        → Hono + tRPC (auth, templates, settings, webhooks)
  gateway/    → Hono standalone (email ingestion, validation, enqueue)
  worker/     → BullMQ worker (dequeues + sends via email-core)

packages/
  shared-types/       → All shared interfaces and types
  email-core/         → Provider registry + dispatch layer
  providers/
    resend/           → ResendAdapter (only concrete implementation)
  db/                 → Drizzle schema + migrations
  queue/              → BullMQ queue definition
  vault/              → SecretStore interface + Vault HTTP client
  sentimail-client/   → Provider-agnostic client SDK (@sentimail/client)
  typescript-config/  → Shared tsconfig base
Core Architectural Invariant
apps/gateway and apps/worker never import from packages/providers/resend directly. They only ever call email-core, which dispatches to the single adapter registered at startup.

Deployment Model: Single Adapter
Self-hosted via Docker. One provider per deployment (e.g. Resend OR Sendgrid). At startup, the chosen adapter is registered; only that adapter is available at runtime.

This is the rule that makes the adapter layer real. Violations must be caught in code review. Note: We plan to revisit adapter registration — see "Open design — Adapter handling" in Phase 4.8. The goal is to avoid requiring registerAdapter() in the gateway process.

Agent Instructions
When working on this project, Cursor Agent must:

Check current phase first — only implement deliverables for the active phase. Do not build ahead.
Never import provider packages directly in apps/ — always go through email-core.
Never store raw secrets in the database — secrets live in Vault. DB stores only the vault_ref path string.
Use Context7 before implementing any task involving: drizzle-orm, better-auth, bullmq, resend, hono, @trpc/server, vitest, svix.
Plan before coding — produce a numbered implementation plan per ticket, wait for approval before writing code.
One task at a time — do not bundle multiple tasks into a single implementation session.
Run pnpm test after every task — do not mark a task complete if tests fail.
Run pnpm build after structural changes — catch type errors across package boundaries early.
Permission Tiers
Table


Tier	Rule
✅ Always	Follow naming conventions, run tests, use shared types, stay in listed files
⚠️ Ask first	Add new dependencies, change DB schema, add env vars, create unlisted files
🚫 Never	Import provider packages in gateway/worker, store secrets in DB, skip migrations, edit CI config
Phase Overview
Table


Phase	Name	What Gets Built
0	Shared Types	All TypeScript interfaces every package depends on
1	Provider Registry	email-core registry + dispatch service
2	Resend Adapter	First concrete ProviderAdapter implementation
3	Turborepo Scaffold	Monorepo structure, apps, tooling, Docker base
4	Auth & Organisations	Better Auth + org plugin + domain restriction
4.8	Package scaffold	TypeScript npm package + local dev flows (sentimail-client)
5	Webhook Listener	Ingest + verify + normalise + store provider events
6	Template Management	Sync, store, and activate provider templates
7	Gateway + Client SDK	POST /emails proxy + @sentimail/client package
8	Monitoring Analysis	Cross-reference analysis, verdicts, email audit UI
9	Fraud Response	Auto-revoke, alert emails, fraud config UI
10	BullMQ Queue	Async job queue, worker process, job status endpoint
11	Vault Integration	Secret storage, key rotation automation
12	Docker & Smoke Test	Full compose stack + end-to-end smoke test
Phase 0 — Shared Types & Provider Contract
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

Phase 1 — Provider Registry & Core Service
The only layer that knows about adapters. Everything else calls this. Single adapter per deployment — chosen at startup, only that adapter available at runtime.

1.1 — Create packages/email-core: init, depends on shared-types only, no provider SDKs

1.2 — Create registry (src/registry.ts): registerAdapter(), getAdapter(). Single adapter storage — no listAdapters.

1.3 — Implement emailCore.sendEmail(orgId, payload, { apiKey }): capability check → getAdapter() → dispatch → return SendResult

1.4 — Implement emailCore.verifyAndNormalizeWebhook(rawBody, headers, webhookSecret): getAdapter() → delegate → return NormalizedWebhookEvent

1.5 — Implement emailCore.listTemplates(opts: { apiKey }): capability check → getAdapter() → delegate → return NormalizedTemplate[]

1.6 — Implement emailCore.createApiKey() and emailCore.deleteApiKey(): capability check → getAdapter() → delegate

1.7 — Export public surface from index.ts: registerAdapter, emailCore, type re-exports only. Nothing internal (registry, getAdapter) is exported.

Phase 2 — Resend Adapter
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

Phase 3 — Turborepo Scaffold
3.1 — Init Turborepo: pnpm-workspace.yaml, turbo.json with build/dev/lint/test pipelines

3.2 — apps/web: Vite + React + TypeScript + Shadcn UI + Tailwind

3.3 — apps/api: Hono + tRPC. Register resendAdapter at startup. Mount Better Auth handler.

3.4 — apps/gateway: Hono standalone. Depends on email-core only. Never imports providers/resend.

3.5 — apps/worker: standalone Node process. Depends on email-core and queue only.

3.6 — packages/typescript-config: shared tsconfig.base.json. All apps extend it.

3.7 — packages/db: drizzle-orm + postgres, drizzle.config.ts, scripts: db:generate, db:migrate, db:studio

3.8 — docker-compose.yml: postgres only at this stage. Verify DB connection.

3.9 — Hookdeck dev tooling: dev:webhook script, document tunnel URL in README.md

Phase 4 — Auth & Organisations
4.1 — Install better-auth in apps/api. Email + password provider. Mount on Hono: app.on(['GET','POST'], '/api/auth/**', ...)

4.2 — Run npx better-auth generate → emit Drizzle schema → add to packages/db/schema → migrate

4.3 — Enable organization() plugin → re-run schema generation → migrate

4.4 — Add provider_configs table: org_id, provider (text, not enum), webhook_secret_ref, api_key_ref, default_from, is_active

4.5 — Domain restriction: ALLOWED_EMAIL_DOMAIN env var, Better Auth before hook on signUp, return 403 on mismatch

4.6 — Auto org creation on API start: if no org exists, create from ORG_NAME env var. First user auto-assigned admin.

4.7 — Auth client in apps/web: src/lib/auth-client.ts, sign-in/sign-up pages, auth guard on all routes

Phase 4.8 — Package scaffold & local development
Create packages/sentimail-client (or equivalent publishable package) with TypeScript npm support and local development flows. Enables shipping @sentimail/client as a standalone package consumers can install.

4.8.1 — Create packages/sentimail-client: init package, tsconfig extending workspace config, package.json with name, version, main/module/types exports, publishConfig if targeting npm

4.8.2 — Add build tooling: tsdown or tsc, build script producing dist/, ensure pnpm build from root includes the package. Export barrel from index.ts (placeholder types/shape for now)

4.8.3 — Document local development flow: workspace:* dependencies for internal consumers, pnpm build from monorepo root, pnpm link or npm pack for external testing. Add to README or CONTRIBUTING.

4.8.4 — Verify: pnpm build succeeds, package can be consumed via workspace:* from apps/gateway or apps/web

Open design — Adapter handling (to be discussed)
Goal: Remove the requirement to call registerAdapter(adapter) in the gateway (or server) process. The gateway should not need to bootstrap the adapter explicitly. Options to explore: config-driven adapter selection, dynamic loading, shared package that registers at import, or env-based provider resolution. Current model: single adapter, registered at startup by the app. No implementation until design is agreed.

Phase 5 — Webhook Listener
5.1 — POST /webhooks/:provider in apps/api. Read raw body as text — never parse before verification.

5.2 — Look up webhookSecret from provider_configs by provider. Call emailCore.verifyAndNormalizeWebhook(). Return 400 if provider not registered.

5.3 — Add webhook_events table: id, org_id, provider, event_type, provider_event_id, normalized_payload (jsonb), analysis_result (jsonb), raw_payload (jsonb), raw_headers (jsonb), received_at

5.4 — Insert NormalizedWebhookEvent into webhook_events after verification. Never store Resend-specific shape in normalized_payload.

5.5 — Test with Hookdeck: register tunnel URL in Resend dashboard, send test email, verify row appears with correct normalized shape.

Phase 6 — Template Management
6.1 — Add templates table: id, org_id, provider (text), provider_template_id, name, alias, is_active, created_at, updated_at

6.2 — tRPC templates.sync: look up active provider_configs, call emailCore.listTemplates(), upsert into templates scoped to (org_id, provider, provider_template_id)

6.3 — tRPC templates.list (filterable by provider) and templates.setActive

6.4 — /templates UI: table with name, alias, provider badge, active toggle, last synced. Sync button label comes from config, not hardcoded.

Phase 7 — Gateway Proxy + Client SDK
7.1 — packages/sentimail-client: SentimailClient class, constructor { gatewayUrl, gatewayApiKey }, sends EmailPayload shape

7.2 — SentimailClient.send(): POST /emails, returns { jobId } or { messageId }, throws typed errors

7.3 — POST /emails in apps/gateway: validate auth, look up provider_configs, fetch key from Vault, call emailCore.sendEmail()

7.4 — Error mapping: ProviderAuthError → 401, ProviderRateLimitError → 429, CapabilityNotSupported → 422, ProviderServerError → 502. No provider-specific language in responses.

7.5 — Gateway auth middleware: validate x-gateway-key header against GATEWAY_SECRET

7.6 — Add sent_emails table: id, org_id, provider, provider_message_id, from, to (text), subject, template_id, sent_via_gateway (bool), raw_provider_response (jsonb), sent_at. Include `is_system: boolean` for emails sent from SYSTEM_FROM_EMAIL or with x-sentimail-system metadata.

7.7 — Log every successful send to sent_emails

7.8 — Dev script: scripts/send-via-gateway.ts using SentimailClient

Phase 8 — Monitoring Analysis
8.1 — Add allowed_link_domains table. tRPC: allowedDomains.list/add/remove

8.2 — Analysis service (triggered on each stored NormalizedWebhookEvent): Skip passedGatewayCheck and passedTemplateCheck when sent_emails.is_system = true or from = SYSTEM_FROM_EMAIL. Otherwise:

payload.emailId → look up sent_emails.provider_message_id — flag if missing or sent_via_gateway: false
payload.templateId → check against active templates
Parse HTML links from raw_provider_response → check domains against allowed_link_domains
Produce AnalysisResult, write to webhook_events.analysis_result
8.3 — /settings/domains UI: list, add, remove allowed domains

8.4 — /emails UI: table with from, to, subject, provider badge, sent_at, gateway check, verdict badge. Filter by provider, verdict, date range.

8.5 — Email detail sheet (Shadcn Sheet): analysis breakdown, sandboxed HTML preview

Phase 9 — Fraud Response Config
9.1 — Add fraud_config table: org_id, alert_emails (text), warn_recipient (bool), warning_template_id, auto_revoke_key (bool)

9.2 — Add api_keys table: id, org_id, provider (text), provider_key_id, key_name, permission, vault_ref (text), is_active, created_at, revoked_at

9.3 — Fraud response service (triggered on verdict: 'fraudulent'):

Alert email → emailCore.sendEmail() to alert_emails
If warn_recipient → send warning via warning_template_id
If auto_revoke_key → emailCore.deleteApiKey() → secretStore.delete() → mark revoked in DB
9.4 — /settings/fraud UI: alert emails, warn recipient toggle, warning template select, auto-revoke toggle

9.5 — /settings/api-keys UI: list with provider badge + status, create (→ Vault → DB), revoke button

Phase 10 — BullMQ Queue
10.1 — Add redis to docker-compose.yml, add REDIS_URL to .env.example

10.2 — packages/queue: install bullmq, export emailQueue, import EmailJobData from shared-types

10.3 — Gateway: replace direct emailCore.sendEmail() with emailQueue.add('send-email', jobData). Return { status: 'queued', jobId }.

10.4 — apps/worker: pull from emailQueue, call emailCore.sendEmail(), on success update sent_emails, on failure rethrow

10.5 — GET /emails/job/:jobId/status: returns { status: 'queued' | 'completed' | 'failed', result?, error? }

10.6 — apiKeys.revoke → emailQueue.pause(). New key activated → emailQueue.resume().

Phase 11 — Vault
11.1 — Add vault service to docker-compose.yml (dev mode). Add VAULT_ADDR, VAULT_TOKEN to .env.example.

11.2 — packages/vault: SecretStore interface + Vault HTTP implementation

ts

Copy
interface SecretStore {
  get(path: string): Promise<string>
  put(path: string, value: string): Promise<void>
  delete(path: string): Promise<void>
}
11.3 — Migrate API key storage: write to Vault at sentimail/{provider}/keys/{id}, store vault_ref in DB. Worker reads from Vault before each send.

11.4 — Auto-rotation flow on fraud + auto_revoke_key: delete old key at provider + Vault → create new key at provider → write to Vault → update DB → resume queue

Phase 12 — Docker & Smoke Test
12.1 — Full docker-compose.yml: postgres, redis, vault, api, gateway, worker, web. All env vars wired.

12.2 — scripts/smoke-test.ts:

Sign up user
Send email via SentimailClient
Assert job queued
Assert worker processes it
Replay Resend webhook via Hookdeck
Assert webhook_events row with correct normalized shape
Assert analysis_result populated
12.3 — CONTRIBUTING.md: checklist for adding a second provider:

Create packages/providers/{name}
Implement ProviderAdapter interface
Write contract tests
Register adapter per current model (see "Open design — Adapter handling" — may change)
Add one provider_configs row for the org
Zero changes to gateway, worker, webhook listener, or client SDK
Quality Gates
Before moving from one phase to the next:

pnpm build passes across all packages
pnpm test passes with no failures
No TypeScript errors
Core architectural invariant not violated (no direct provider imports in apps/)
DB migrations run cleanly on a fresh schema
New env vars documented in .env.example