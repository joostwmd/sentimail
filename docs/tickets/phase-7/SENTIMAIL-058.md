# SENTIMAIL-058 — Template Test Button & Send Flow

## Goal

Add a "Test" button to each template row that opens a dialog. User enters recipient email and optionally template variables. On submit, the system sends the template via the gateway (using SentimailClient). Success/error feedback via toast.

## Background / Context

- Depends on SENTIMAIL-054–057
- ROADMAP Phase 7.5
- Gateway send-mail already supports `templateId` and `templateData` in [apps/gateway/src/trpc/routers/send-mail.ts](apps/gateway/src/trpc/routers/send-mail.ts)
- Server has SentimailClient, GATEWAY_URL, GATEWAY_SECRET in [packages/api/src/routers/gateway.ts](packages/api/src/routers/gateway.ts)

## Tech Stack & Constraints

- tRPC mutation from server → SentimailClient → gateway HTTP
- Template row has provider_template_id and provider — needed for send
- From address: provider_configs.default_from or env.SYSTEM_FROM_EMAIL
- EmailPayload: from, to, templateId (provider_template_id), templateData (optional)

## Implementation Plan

### 1. tRPC templates.sendTest

1.1. Add to `packages/api/src/routers/templates.ts`:
   - Input: `z.object({
       templateId: z.string().uuid(),
       to: z.string().email(),
       templateData: z.record(z.string(), z.string()).optional(),
     })`
   - Look up template by id in DB, verify org ownership
   - Get from address: query provider_configs for org+template.provider → default_from; else env.SYSTEM_FROM_EMAIL
   - Instantiate SentimailClient with env.GATEWAY_URL, env.GATEWAY_SECRET, template.provider
   - Call `client.send({ from, to: [input.to], templateId: template.providerTemplateId, templateData: input.templateData })`
   - Return SendResult

1.2. Use provider from template row (not from input) — template is org-scoped and has provider

### 2. Test dialog component

2.1. Create `apps/web/src/components/templates/test-template-dialog.tsx`:
   - Props: `template: { id, providerTemplateId, name, provider }`, `open`, `onOpenChange`, `onSuccess`
   - Form: To (email input, required), Template data (optional — JSON key-value or simple fields; can be minimal/placeholder for Phase 7)
   - For simplicity, omit templateData input initially — pass empty object. Templates without variables will work. Add templateData UI in a follow-up if needed.
   - Submit: call `trpc.templates.sendTest.mutate({ templateId: template.id, to })`
   - On success: toast.success, onOpenChange(false), onSuccess?.()
   - On error: toast.error

### 3. Wire Test button to TemplateCell

3.1. Update [apps/web/src/components/templates/template-cell.tsx](apps/web/src/components/templates/template-cell.tsx) (from SENTIMAIL-057):
   - Add Test button (e.g. "Test" or icon)
   - On click: open TestTemplateDialog with template
   - Pass template prop (id, providerTemplateId, name, provider)

### 4. Error handling

4.1. Template not found or wrong org → NOT_FOUND
4.2. SentimailClient / gateway errors → map to TRPCError, generic message to user

## Files / Areas to Touch

- `packages/api/src/routers/templates.ts` — add sendTest mutation
- `apps/web/src/components/templates/test-template-dialog.tsx` — new
- `apps/web/src/components/templates/template-cell.tsx` — add Test button, dialog state

## Acceptance Criteria

- Each template row has a Test button
- Clicking Test opens dialog with "To" email input
- Submit sends template via gateway, shows toast on success/error
- Dialog closes on success
- `pnpm build` succeeds from root

## Testing Scope

- Manual validation
- Optional: unit test for sendTest with mocked SentimailClient

## Boundaries

**✅ Always do:**
- Use SentimailClient for gateway call
- Verify template ownership (org) before send
- Use provider from template, not input

**🚫 Never do:**
- Call provider API directly (use gateway)
- Expose gateway secret to client
