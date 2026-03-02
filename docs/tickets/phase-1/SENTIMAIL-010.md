# SENTIMAIL-010 — Implement emailCore.sendEmail()

## Goal

Implement `emailCore.sendEmail()` in `packages/email-core`. This method validates capabilities against the payload, fetches the adapter from the registry, and delegates to `adapter.send()`.

## Background / Context

- **Depends on:** SENTIMAIL-008 (scaffold), SENTIMAIL-009 (registry)
- ROADMAP.md Phase 1.3 specifies: capability check → dispatch → return SendResult
- Core architectural invariant: gateway and worker call emailCore, never providers directly
- See [packages/shared-types/src/email-payload.ts](packages/shared-types/src/email-payload.ts) for EmailPayload
- See [packages/shared-types/src/provider-capabilities.ts](packages/shared-types/src/provider-capabilities.ts) for ProviderCapabilities
- `CapabilityNotSupported` from shared-types is thrown when the adapter lacks required capabilities

## Tech Stack & Constraints

- TypeScript
- Import `CapabilityNotSupported` from `@sentimail/shared-types`
- Capability checks: throw `CapabilityNotSupported` before dispatching if payload requires a capability the adapter does not support

## Research Step

Not required — straightforward delegation with capability gating.

## Implementation Plan

1. Create `packages/email-core/src/email-core.ts`:
   - Export a singleton object `emailCore` with one method: `sendEmail`
   - Signature: `sendEmail(orgId: string, provider: string, payload: EmailPayload, opts: { apiKey: string }): Promise<SendResult>`
   - Use `getAdapter(provider)` from registry — will throw if provider unknown
   - Capability check: if `payload.html` is present and truthy, and `adapter.capabilities.supportsHtmlSend` is false → throw `new CapabilityNotSupported("Provider does not support HTML send")` (or similar message)
   - Capability check: if `payload.templateId` or `payload.templateData` is present and truthy, and `adapter.capabilities.supportsTemplateSend` is false → throw `new CapabilityNotSupported("Provider does not support template send")`
   - Otherwise: `return adapter.send(payload, { apiKey: opts.apiKey })`

2. Add unit tests in `packages/email-core/src/__tests__/email-core.test.ts`:
   - Mock/stub adapter; register it; call sendEmail with valid payload → returns SendResult from adapter
   - Adapter with `supportsHtmlSend: false`; payload with `html: "<p>Hi</p>"` → throws CapabilityNotSupported
   - Adapter with `supportsTemplateSend: false`; payload with `templateId: "tmpl_1"` → throws CapabilityNotSupported
   - Unknown provider → throws (from getAdapter)

3. Run `pnpm build` and `pnpm test` from workspace root — must pass

## Files / Areas to Touch

- `packages/email-core/src/email-core.ts` — new file
- `packages/email-core/src/__tests__/email-core.test.ts` — new file

## Acceptance Criteria

- `emailCore.sendEmail(orgId, provider, payload, { apiKey })` calls `adapter.send(payload, { apiKey })` and returns its result when capabilities match
- Payload with `html: "<p>x</p>"` and adapter with `supportsHtmlSend: false` → throws `CapabilityNotSupported`
- Payload with `templateId: "x"` and adapter with `supportsTemplateSend: false` → throws `CapabilityNotSupported`
- Payload with only `text` (no html, no template) and adapter with `supportsHtmlSend: false` → succeeds (no capability violation)
- Unknown provider → throws (Error from getAdapter)
- All unit tests pass
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests only:
- Happy path delegation
- Capability rejection for HTML and template
- Unknown provider throws
- Text-only payload succeeds when html/template not required

## Boundaries

**✅ Always do without asking:**

- Use `CapabilityNotSupported` from shared-types
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding new capability checks not in ROADMAP
- Changing the method signature

**🚫 Never do:**

- Import from `packages/providers/*`
- Call any provider SDK directly
- Export internal registry functions from this ticket (index.ts wiring is SENTIMAIL-014)
