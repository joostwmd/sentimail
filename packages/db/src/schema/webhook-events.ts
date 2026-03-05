import { relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { organization } from "./auth";

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    eventType: text("event_type").notNull(),
    providerEventId: text("provider_event_id"),
    normalizedPayload: jsonb("normalized_payload").notNull(),
    analysisResult: jsonb("analysis_result"),
    rawPayload: jsonb("raw_payload").notNull(),
    rawHeaders: jsonb("raw_headers"),
    receivedAt: timestamp("received_at").notNull(),
  },
  (table) => [
    index("webhook_events_org_id_received_at_idx").on(
      table.orgId,
      table.receivedAt
    ),
    index("webhook_events_provider_event_id_idx").on(table.providerEventId),
  ]
);

export const webhookEventsRelations = relations(
  webhookEvents,
  ({ one }) => ({
    organization: one(organization, {
      fields: [webhookEvents.orgId],
      references: [organization.id],
    }),
  })
);
