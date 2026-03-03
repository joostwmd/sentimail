# SENTIMAIL-027 — Hookdeck dev tooling

## Goal

Set up Hookdeck CLI for local webhook development. Add a `dev:webhook` npm script that runs the tunnel, document the setup in README.md, and add the necessary env vars to `.env.example`. Enables testing Resend webhooks locally before Phase 5 ships the webhook route.

## Background / Context

- ROADMAP.md Phase 3.9 specifies: Hookdeck dev tooling — `dev:webhook` script, document tunnel URL in README.md
- Phase 5.1 adds `POST /webhooks/:provider` in apps/server; Resend will send to that route
- Hookdeck CLI creates a secure tunnel: a public HTTPS URL forwards to `http://localhost:PORT/path`
- The tunnel URL (e.g. `https://hkdk.events/src_xxx`) is registered in the Resend dashboard as the webhook endpoint
- No Hookdeck config exists yet in the project

## Tech Stack & Constraints

- Hookdeck CLI via `hookdeck-cli` npm package (add to pnpm catalog, install as root devDependency)
- Server runs on port 3000; webhook route will be `/webhooks/resend` (Phase 5)
- `hookdeck listen` creates source + connection dynamically; no project-level config file required for basic setup

## Research Step

Before implementing, use Context7 or Hookdeck docs to verify:

- `hookdeck-cli` npm package name and installation
- `hookdeck listen [port] [source-name] [--path /path]` — exact syntax and flags
- Whether `HOOKDECK_API_KEY` is required for `listen` (login creates persisted sessions; guest mode works without)

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add `hookdeck-cli` to `pnpm-workspace.yaml` catalog (pin a recent stable version)

2. Add `hookdeck-cli` as root devDependency in `package.json`

3. Add `dev:webhook` script to root `package.json`:
   - `hookdeck listen 3000 resend --path /webhooks/resend`
   - Server runs on 3000; forward path matches Phase 5 route

4. Update `.env.example` with:
   - `HOOKDECK_API_KEY=` — optional; required for persisted sessions and dashboard access. Without it, CLI uses a temporary guest account
   - `HOOKDECK_WEBHOOK_URL=` — the tunnel URL output when `dev:webhook` runs; paste this into Resend Dashboard → Webhooks → Endpoint URL

5. Add "Webhook development" section to `README.md`:
   - Prerequisites: server running (`pnpm dev:server`), Hookdeck CLI (via `pnpm dev:webhook` or global install)
   - Step 1: Run `hookdeck login` (optional but recommended — persists to account)
   - Step 2: Start server: `pnpm dev:server`
   - Step 3: Start tunnel: `pnpm dev:webhook` — copy the Event URL from the CLI output
   - Step 4: In Resend Dashboard → Webhooks → Add Webhook → paste Event URL as endpoint, select events (e.g. `email.sent`, `email.delivered`, `email.bounced`)
   - Step 5: Send a test email; webhook events appear in Hookdeck CLI and hit your local server
   - Note: Replay events from Hookdeck dashboard for debugging

6. Run `pnpm install` — verify hookdeck-cli is installed
7. Run `pnpm dev:webhook` (with server running in another terminal) — tunnel should start and show Event URL

## Files / Areas to Touch

- `pnpm-workspace.yaml` — add hookdeck-cli to catalog
- `package.json` — add dev:webhook script, hookdeck-cli devDependency
- `.env.example` — add HOOKDECK_API_KEY, HOOKDECK_WEBHOOK_URL
- `README.md` — add "Webhook development" section

## Acceptance Criteria

- `hookdeck-cli` in pnpm catalog and root devDependencies
- `pnpm dev:webhook` runs `hookdeck listen 3000 resend --path /webhooks/resend`
- `.env.example` documents HOOKDECK_API_KEY and HOOKDECK_WEBHOOK_URL
- README has clear "Webhook development" section: login, start server, start tunnel, register URL in Resend, trigger test
- `pnpm install` and `pnpm build` pass
- No TypeScript errors (no code changes in app packages)

## Testing Scope

Manual: run `pnpm dev:webhook`, confirm tunnel starts and displays Event URL. Full webhook flow requires Phase 5 route — document for future use.

## Boundaries

**✅ Always do without asking:**

- Use `hookdeck listen 3000 resend --path /webhooks/resend` (matches Phase 5 route)
- Stay within the files listed above
- Document both guest mode (no login) and logged-in mode (HOOKDECK_API_KEY)

**⚠️ Ask before doing:**

- Adding a project-level Hookdeck config file (e.g. hookdeck.yml) — only if CLI supports it
- Changing port or path (should match server and Phase 5 route)

**🚫 Never do:**

- Commit HOOKDECK_API_KEY or webhook secrets
- Add Hookdeck to app runtime dependencies (dev tooling only)
