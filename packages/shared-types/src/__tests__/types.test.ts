import type {
  AnalysisResult,
  EmailJobData,
  EmailPayload,
  NormalizedTemplate,
  NormalizedWebhookEvent,
  ProviderAdapter,
  ProviderCapabilities,
  SendResult,
} from "../index.js";

// Type-check: minimal EmailPayload compiles
const p: EmailPayload = { from: "a@b.com", to: ["c@d.com"] };

// Type-check: minimal SendResult compiles
const r: SendResult = { ok: true };

// Type-check: SendResult with providerMessageId compiles (acceptance criteria)
const r2: SendResult = { ok: true, providerMessageId: "msg_123" };

// Type-check: NormalizedWebhookEvent compiles (acceptance criteria)
const e: NormalizedWebhookEvent = {
  type: "email.sent",
  provider: "resend",
  providerEventId: "ev_1",
  timestamp: "2026-01-01T00:00:00Z",
  payload: {},
  raw: null,
};

// Type-check: NormalizedTemplate compiles (acceptance criteria)
const t: NormalizedTemplate = {
  providerTemplateId: "tmpl_1",
  name: "Welcome",
  createdAt: "2026-01-01",
};

// Type-check: ProviderCapabilities compiles (acceptance criteria)
const c: ProviderCapabilities = {
  supportsTemplates: true,
  supportsTemplateSend: true,
  supportsHtmlSend: true,
  supportsWebhookVerification: true,
  supportsApiKeyManagement: true,
  supportsListTemplates: true,
};

// Satisfies assertions for interface shape verification
void ({ from: "a@b.com", to: ["c@d.com"] } satisfies EmailPayload);
void ({ ok: true } satisfies SendResult);

// Type-check: type accepts all literals and string (extensibility)
void ({ type: "email.sent", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ type: "email.delivered", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ type: "email.opened", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ type: "email.complained", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ type: "email.delayed", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ type: "email.clicked", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null, clickData: { link: "https://x.com" } } satisfies NormalizedWebhookEvent);
void ({ type: "email.bounced", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null, bounceData: { type: "Permanent" } } satisfies NormalizedWebhookEvent);
void ({ type: "email.failed", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null, failureData: {} } satisfies NormalizedWebhookEvent);
void ({ type: "custom.event", provider: "x", providerEventId: "1", timestamp: "2026-01-01", payload: {}, raw: null } satisfies NormalizedWebhookEvent);
void ({ providerTemplateId: "tmpl_1", name: "Welcome", createdAt: "2026-01-01" } satisfies NormalizedTemplate);
void ({
  supportsTemplates: true,
  supportsTemplateSend: true,
  supportsHtmlSend: true,
  supportsWebhookVerification: true,
  supportsApiKeyManagement: true,
  supportsListTemplates: true,
} satisfies ProviderCapabilities);

// Type-check: AnalysisResult compiles (acceptance criteria)
const a: AnalysisResult = {
  passedGatewayCheck: true,
  passedTemplateCheck: true,
  passedLinkCheck: true,
  suspiciousLinks: [],
  verdict: "clean",
};

// Type-check: EmailJobData compiles (acceptance criteria)
const j: EmailJobData = {
  orgId: "org_1",
  provider: "resend",
  dedupeKey: "k",
  requestId: "r",
  payload: { from: "a@b.com", to: ["c@d.com"] },
};

void ({ passedGatewayCheck: true, passedTemplateCheck: true, passedLinkCheck: true, suspiciousLinks: [], verdict: "clean" } satisfies AnalysisResult);
void ({ orgId: "org_1", provider: "resend", dedupeKey: "k", requestId: "r", payload: p } satisfies EmailJobData);

// Type-check: minimal ProviderAdapter stub (only required methods) satisfies
const minimalAdapter = {
  id: "x",
  capabilities: c,
  send: async () => ({ ok: true }),
  verifyAndNormalizeWebhook: async () => e,
} satisfies ProviderAdapter;

// Type-check: full ProviderAdapter stub (including optional methods) satisfies
const fullAdapter = {
  id: "resend",
  capabilities: c,
  send: async () => ({ ok: true }),
  verifyAndNormalizeWebhook: async () => e,
  listTemplates: async () => [t],
  createApiKey: async () => ({ id: "key_1", secret: "sk_xxx" }),
  deleteApiKey: async () => {},
} satisfies ProviderAdapter;

void p;
void r;
void r2;
void e;
void t;
void c;
void a;
void j;
void minimalAdapter;
void fullAdapter;
