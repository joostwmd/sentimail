# SENTIMAIL-032 — Invite-only sign-up gate

## Goal

Disable public sign-up. Add a Better Auth `before` hook on the sign-up path that rejects requests unless the user's email has a pending organization invitation. Admin-created users (bootstrap) bypass this hook entirely since they are created server-side via `auth.api.createUser()`.

## Background / Context

- ROADMAP.md Phase 4.5 (revised): No domain restriction — full invite-only
- Plan: Better Auth `hooks.before` on sign-up endpoint; query invitation table for non-expired pending invite matching the email; if none found → return 403
- Bootstrap admin (SENTIMAIL-033) is created via server API, never hits the sign-up endpoint — no special case needed in hook
- Invited users: when they click the invite link, they land on sign-up; the hook allows them because a pending invite exists

## Tech Stack & Constraints

- Better Auth `hooks.before` — matcher for sign-up path
- Access to invitation table (Better Auth organization plugin schema)
- Return 403 with clear error when no invite found

## Research Step

Before implementing, use Context7 or Better Auth docs to verify:

- `hooks.before` matcher syntax for path (e.g. `sign-up/email` or `/api/auth/sign-up/email`)
- How to access database/adapter from hook context to query invitations
- Invitation table schema: email, expiresAt, status fields

Summarize findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. In `apps/server/src/auth.ts`, add `hooks.before` array:
   - Matcher: sign-up path (exact path depends on Better Auth — e.g. `**/sign-up/email` or similar)
   - Handler: extract email from request body; query invitation table for row where email matches, status is pending, expiresAt > now
   - If no matching invite: return response with status 403 and body explaining invite-only
   - If match found: allow request to proceed (return nothing or next)

2. Ensure hook does not block server-side `createUser` calls — those use a different code path and never hit the sign-up HTTP handler

3. Update `.env.example` and `README.md`:
   - Document that sign-up is invite-only; admin must invite all members
   - No self-registration without an invite

## Files / Areas to Touch

- `apps/server/src/auth.ts` — hooks.before
- `.env.example` — add comment about invite-only (no new vars)
- `README.md` — add "User access" or "Invite-only" section

## Acceptance Criteria

- Sign-up request with no pending invite → 403
- Sign-up request with valid pending invite for email → allowed
- Bootstrap admin creation (SENTIMAIL-033) is not affected — works independently
- Documentation updated
- `pnpm build` passes

## Testing Scope

Manual or integration: attempt sign-up without invite (403); with invite (allowed). Bootstrap flow still creates admin. Unit test for hook logic acceptable.

## Boundaries

**✅ Always do without asking:**

- Use invitation table from Better Auth org plugin
- Extract domain safely (N/A — we use invite existence, not domain)
- Stay within listed files

**⚠️ Ask before doing:**

- Adding domain restriction as fallback (out of scope — full invite-only)

**🚫 Never do:**

- Block server-side createUser or internal auth API calls
- Store invitation state outside Better Auth schema
