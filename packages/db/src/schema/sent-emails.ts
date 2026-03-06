import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const sentEmails = pgTable(
  "sent_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id"),
    provider: text("provider").notNull(),
    providerMessageId: text("provider_message_id"),
    from: text("from").notNull(),
    to: text("to").notNull(),
    subject: text("subject"),
    templateId: text("template_id"),
    sentViaGateway: boolean("sent_via_gateway").notNull(),
    isSystem: boolean("is_system").notNull(),
    rawProviderResponse: jsonb("raw_provider_response"),
    sentAt: timestamp("sent_at").notNull(),
    internalFlag: boolean("internal_flag").default(false).notNull(),
    gatewayRequestId: text("gateway_request_id"),
    correlationHash: text("correlation_hash"),
    priority: integer("priority").default(2).notNull(),
  },
  (table) => [
    index("sent_emails_org_id_sent_at_idx").on(table.orgId, table.sentAt),
    index("sent_emails_provider_message_id_idx").on(table.providerMessageId),
    index("sent_emails_correlation_hash_idx").on(table.correlationHash),
  ],
);
