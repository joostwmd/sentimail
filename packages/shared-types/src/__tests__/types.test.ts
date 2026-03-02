import type { EmailPayload, SendResult } from "../index.js";

// Type-check: minimal EmailPayload compiles
const p: EmailPayload = { from: "a@b.com", to: ["c@d.com"] };

// Type-check: minimal SendResult compiles
const r: SendResult = { ok: true };

// Type-check: SendResult with providerMessageId compiles (acceptance criteria)
const r2: SendResult = { ok: true, providerMessageId: "msg_123" };

// Satisfies assertions for interface shape verification
void ({ from: "a@b.com", to: ["c@d.com"] } satisfies EmailPayload);
void ({ ok: true } satisfies SendResult);

void p;
void r;
void r2;
