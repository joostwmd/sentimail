# SENTIMAIL-007 — Define typed error classes

## Goal

Add six typed error classes to `packages/shared-types`: `CapabilityNotSupported`, `WebhookVerificationError`, `ProviderAuthError`, `ProviderRateLimitError`, `ProviderServerError`, `ApiKeyDeleteError`. These are thrown by adapters and caught by the gateway for mapping to HTTP response codes.

## Background / Context

- **Depends on:** SENTIMAIL-001 (packages/shared-types scaffold must exist)
- ROADMAP.md Phase 0.10 specifies the six error classes
- Used for: 401 (ProviderAuthError), 429 (ProviderRateLimitError), 422 (CapabilityNotSupported), 502 (ProviderServerError), 400 (WebhookVerificationError), etc.
- All must extend `Error` so they can be caught with `instanceof Error` and rethrown

## Tech Stack & Constraints

- Plain JavaScript/TypeScript classes extending `Error`
- Constructor accepts `message: string`; optionally `cause?: unknown` for error chaining (optional, not in ROADMAP — stick to `message` only unless ROADMAP specifies)
- Call `super(message)` and set `Object.setPrototypeOf(this, ErrorClassName.prototype)` if needed for `instanceof` in some environments
- No runtime dependencies — native Error only

## Research Step

Before planning or implementing, use Context7 to fetch current docs for:

- TypeScript / JavaScript — extending Error correctly for `instanceof` and stack traces
- Node.js — Error subclassing best practices

Summarize relevant findings in 3–5 bullet points before proceeding.

## Implementation Plan

1. Create `packages/shared-types/src/errors.ts` with six classes:
   - `CapabilityNotSupported`
   - `WebhookVerificationError`
   - `ProviderAuthError`
   - `ProviderRateLimitError`
   - `ProviderServerError`
   - `ApiKeyDeleteError`

2. Each class:
   - `extends Error`
   - Constructor: `constructor(message: string)`
   - Call `super(message)` and `Object.setPrototypeOf(this, ClassName.prototype)` to ensure correct `instanceof` behavior across ES5/ESNext boundaries
   - Set `this.name = "CapabilityNotSupported"` (or respective name) for better error messages

3. Update `packages/shared-types/src/index.ts` to export all six classes (value exports, not type-only)

4. Add unit tests: each class `instanceof Error`, each class `instanceof` its own type, `throw new X("msg")` is catchable

5. Run `pnpm build` from workspace root — must pass

## Files / Areas to Touch

- `packages/shared-types/src/errors.ts` — new file
- `packages/shared-types/src/index.ts` — add value exports for all six error classes
- `packages/shared-types/src/__tests__/errors.test.ts` — unit tests (optional but recommended)

## Acceptance Criteria

- All six classes exist and extend `Error`
- `new CapabilityNotSupported("test") instanceof Error` is true
- `new CapabilityNotSupported("test") instanceof CapabilityNotSupported` is true
- `throw new ProviderAuthError("unauthorized")` compiles and can be caught
- `import { CapabilityNotSupported, WebhookVerificationError, ProviderAuthError, ProviderRateLimitError, ProviderServerError, ApiKeyDeleteError } from "@sentimail/shared-types"` resolves
- Each constructor stores the message such that `err.message === "expected message"`
- `pnpm build` passes
- No TypeScript errors

## Testing Scope

Unit tests for all six error classes:
- `instanceof Error`
- `instanceof <ClassName>`
- `message` property equals constructor argument
- `throw` and `catch` works

## Boundaries

**✅ Always do without asking:**

- Follow Error subclassing patterns
- Stay within the files listed above

**⚠️ Ask before doing:**

- Adding `cause` or other Error options not in ROADMAP
- Creating files not listed

**🚫 Never do:**

- Add non-Error base classes
- Modify other packages
- Use third-party error libraries
