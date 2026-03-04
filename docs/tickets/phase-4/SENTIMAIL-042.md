# SENTIMAIL-042 — Adapter handling design discussion (ADR)

## Goal

Document the problem of adapter registration for `email-core` and evaluate three design options. This is a **design / ADR ticket** — no implementation. Decision to be made before Phase 5.

## Background / Context

- `email-core` requires a registered adapter to send emails; `emailCore.sendEmail()` dispatches to it
- Today: `apps/server/src/index.ts` calls `registerAdapter(resendAdapter)` at startup
- `packages/auth/src/system-email.ts` uses `emailCore.sendEmail()` — relies on server having registered the adapter
- Gateway will need to send emails (or will route via server) — which process registers the adapter?
- Multiple processes (server, gateway, future workers) may need email capability — repeating `registerAdapter()` in each is error-prone

## Problem Statement

Every process that calls `emailCore.sendEmail()` must call `registerAdapter()` first. If a process forgets to register, sends fail at runtime. Current usage:

| Process / Package | Registers adapter? | Calls sendEmail? |
|------------------|--------------------|------------------|
| apps/server      | Yes (index.ts)     | Indirectly via auth/system-email |
| packages/auth    | No                 | Yes (system-email.ts) — assumes server registered it |
| apps/gateway     | Not yet            | Will need it (Phase 7) |

## Options

### Option A: Env-driven auto-registration

`email-core` reads `MAIL_PROVIDER` (e.g. `resend`) from env and dynamically imports the adapter on first `sendEmail` call. No explicit `registerAdapter()` needed.

**Pros:**

- Zero boilerplate in apps
- Single source of truth (env)
- New processes automatically get adapter when env is set

**Cons:**

- Dynamic import adds complexity
- All adapter packages must be installed (or conditional deps)
- Less explicit — harder to trace where adapter comes from

### Option B: Shared bootstrap package

Create `@sentimail/email-bootstrap` that registers the adapter when imported. Apps do `import "@sentimail/email-bootstrap"` at startup (e.g. in index.ts before any email usage).

**Pros:**

- Explicit import — clear that bootstrap runs
- Single place to configure which adapter to register
- No dynamic imports

**Cons:**

- Extra package to maintain
- Apps must remember to import it
- Order of imports matters (bootstrap before email-core usage)

### Option C: Keep explicit registration (status quo)

Each app that needs email calls `registerAdapter(resendAdapter)` at startup. No change to current design.

**Pros:**

- No new abstractions
- Full control and visibility at app level
- Works today

**Cons:**

- Boilerplate in every process
- Easy to forget; fails at runtime if omitted
- Duplication across server, gateway, future workers

## Implementation Plan

**None** — this ticket produces a design document only.

1. Create `docs/adr/ADR-XXX-adapter-registration.md` (or add to `docs/design/`) with the problem and options above

2. Add a "Decision" section (TBD until review):
   - Placeholder: "Decision pending. To be resolved before Phase 5."

3. Reference this ticket from ROADMAP Phase 5 and any adapter-related tickets

## Files / Areas to Touch

- `docs/adr/ADR-XXX-adapter-registration.md` — new (or equivalent design doc location)
- Optionally: `ROADMAP.md` or `docs/tickets/` — link to ADR

## Acceptance Criteria

- Design doc exists with problem statement
- All three options documented with pros/cons
- Decision placeholder included
- No code changes

## Testing Scope

N/A — design ticket.

## Boundaries

**✅ Always do without asking:**

- Document only; no implementation
- Stay neutral — present options, do not advocate

**⚠️ Ask before doing:**

- Adding a recommended option (requires stakeholder input)
- Changing existing adapter code

**🚫 Never do:**

- Implement any of the options (separate ticket after decision)
- Modify email-core or adapter packages
