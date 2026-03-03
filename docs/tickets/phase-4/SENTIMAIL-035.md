# SENTIMAIL-035 — System email trust contract

## Goal

Establish the contract that emails sent from `SYSTEM_FROM_EMAIL` are trusted system emails. Document that Phase 7 `sent_emails` table will include `is_system: boolean`, and Phase 8 analysis will skip `passedGatewayCheck` and `passedTemplateCheck` for those emails. No code or DB changes in this ticket — documentation and ROADMAP annotations only.

## Background / Context

- Sentimail sends its own emails (invites, verification, reset) — these bypass the gateway and are sent directly. When they flow back via Resend webhooks, the analysis engine would otherwise flag them as "not sent via gateway" or "unknown template"
- Contract: emails from `SYSTEM_FROM_EMAIL` are auto-trusted; Phase 8 will bypass fraud checks for them
- Phase 7 will add `is_system` to `sent_emails` when logging system-originated sends (or when routing via gateway with metadata)
- This ticket documents the contract so Phase 7 and Phase 8 implementers know the rules

## Implementation Plan

1. Update `.env.example`:
   - Add or clarify comment on `SYSTEM_FROM_EMAIL`: "All system emails (invites, verification, reset) use this address. Phase 8 analysis auto-trusts this sender and skips gateway/template checks."

2. Add "System emails" section to `README.md`:
   - Explain that Sentimail sends internal emails (invites, verification, password reset)
   - These use `SYSTEM_FROM_EMAIL` and `SYSTEM_EMAIL_API_KEY`
   - Phase 8 analysis treats these as trusted — no false positives for fraud checks
   - Link or reference Phase 7 `is_system` flag and Phase 8 bypass logic

3. Add annotations to `ROADMAP.md`:
   - Phase 7.6 (sent_emails): add note "Include `is_system: boolean` for emails sent from SYSTEM_FROM_EMAIL or with x-sentimail-system metadata"
   - Phase 8.2 (analysis): add note "Skip passedGatewayCheck and passedTemplateCheck when sent_emails.is_system = true or from = SYSTEM_FROM_EMAIL"

## Files / Areas to Touch

- `.env.example` — clarify SYSTEM_FROM_EMAIL comment
- `README.md` — new "System emails" section
- `ROADMAP.md` — Phase 7.6 and Phase 8.2 annotations

## Acceptance Criteria

- `.env.example` documents the trust contract for SYSTEM_FROM_EMAIL
- README has a "System emails" section explaining the flow and Phase 8 bypass
- ROADMAP Phase 7.6 and 8.2 include the `is_system` / bypass notes
- No code or schema changes — documentation only

## Testing Scope

N/A — documentation ticket.

## Boundaries

**✅ Always do without asking:**

- Stay within documentation files
- Do not implement Phase 7 or Phase 8 logic

**🚫 Never do:**

- Add DB migrations or code changes
- Implement analysis bypass logic (Phase 8)
