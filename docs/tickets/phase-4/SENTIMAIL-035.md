# SENTIMAIL-035 — Auth email transport via email-core

## Goal

Wire Better Auth callbacks (`sendVerificationEmail`, `sendResetPassword`, `sendInvitationEmail`) to `emailCore.sendEmail()` using system-level env config. System emails use `SYSTEM_EMAIL_API_KEY` and `SYSTEM_FROM_EMAIL` — independent of per-org provider_configs. When the key is not set, log a warning and print the link to console (n8n-style manual fallback).

## Background / Context

- Plan: Auth emails (verification, reset, invites) must be sent via email-core, not direct Resend import (architectural invariant)
- System emails are separate from org provider configs — avoids bootstrap chicken-and-egg (no provider_config row at first run)
- Phase 7 upgrade path: `system-email.ts` can later be swapped to use `SentimailClient` → gateway for unified audit trail
- Bootstrap admin creation (SENTIMAIL-033) never triggers sendVerificationEmail — no circular dependency at boot

## Tech Stack & Constraints

- `@sentimail/email-core` — `emailCore.sendEmail(orgId, payload, { apiKey })`
- System emails: use a synthetic orgId or pass-through — email-core sends via the registered adapter (Resend) with the given apiKey
- Never import `@sentimail/providers-resend` directly

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- `emailVerification.sendVerificationEmail` — callback signature: `({ user, url }) => Promise<void>`
- `emailAndPassword.sendResetPassword` — callback signature
- `organization.sendInvitationEmail(data)` — data shape: `email`, `inviter`, `organization`, `id` (invitationId), etc.
- email-core `sendEmail` — does it require orgId? Check interface for system/global sends

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Add env vars to `.env.example`:
   - `SYSTEM_EMAIL_API_KEY=` — Resend API key (or provider key) for system/auth emails
   - `SYSTEM_FROM_EMAIL=` — from address for all system emails (e.g. `noreply@yourdomain.com`)

2. Create `apps/server/src/system-email.ts`:
   - `sendSystemEmail({ to, subject, html })` — reads SYSTEM_EMAIL_API_KEY, SYSTEM_FROM_EMAIL from env
   - If SYSTEM_EMAIL_API_KEY not set: log warning, return (caller may log link to console)
   - Call `emailCore.sendEmail(...)` with system apiKey — check email-core API for orgId requirement (may need a placeholder or special handling for system sends)
   - Export `sendSystemEmail`

3. In `apps/server/src/auth.ts`, wire callbacks:
   - `emailVerification.sendVerificationEmail`: call `sendSystemEmail({ to: user.email, subject: "Verify your email", html: \`Click: ${url}\` })`; if send skipped, log url
   - `emailAndPassword.sendResetPassword`: same pattern
   - `organization.sendInvitationEmail(data)`: build invite link `{baseURL}/accept-invitation/{data.id}`, call `sendSystemEmail`, or log link if no key

4. Ensure Resend adapter is registered at server startup (already done in Phase 3) — email-core must have an adapter to dispatch to

## Files / Areas to Touch

- `apps/server/src/system-email.ts` — new helper
- `apps/server/src/auth.ts` — wire all three callbacks
- `.env.example` — SYSTEM_EMAIL_API_KEY, SYSTEM_FROM_EMAIL

## Acceptance Criteria

- Verification emails sent via email-core when SYSTEM_EMAIL_API_KEY is set
- Reset password emails sent via email-core when key is set
- Invitation emails sent via email-core when key is set
- When key not set: no throw; log warning + log link to console for manual use
- No direct import of providers/resend
- `pnpm build` passes

## Testing Scope

Manual: set SYSTEM_EMAIL_API_KEY, trigger verification/invite/reset — verify email received. Unset key — verify fallback logging. Unit test for sendSystemEmail conditional logic acceptable.

## Boundaries

**✅ Always do without asking:**

- Use email-core only; never provider packages
- Fallback to console log when key missing
- Stay within listed files

**⚠️ Ask before doing:**

- Adding a separate SMTP transport for auth (out of scope — use Resend via email-core)
- Changing email-core to support "system" sends without orgId (if required)

**🚫 Never do:**

- Import from packages/providers/resend
- Store or log raw API keys
