import { relations, sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { organization } from "./auth";
import { sentEmails } from "./sent-emails";

export const analysisResultEnum = pgEnum("analysis_result", [
  "legit",
  "fraud",
  "suspicious",
]);

export const sentByEnum = pgEnum("sent_by", ["app", "system", "external"]);

export const emailAnalysis = pgTable(
  "email_analysis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    sentEmailId: uuid("sent_email_id")
      .notNull()
      .references(() => sentEmails.id, { onDelete: "cascade" }),
    result: analysisResultEnum("result").notNull(),
    sentBy: sentByEnum("sent_by").notNull(),
    analysisDetails: jsonb("analysis_details").notNull(),
    webhookEventsAnalyzed: uuid("webhook_events_analyzed")
      .array()
      .notNull()
      .default(sql`ARRAY[]::uuid[]`),
    analyzedAt: timestamp("analyzed_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("email_analysis_sent_email_id_uidx").on(table.sentEmailId),
    index("email_analysis_org_id_analyzed_at_idx").on(
      table.orgId,
      table.analyzedAt
    ),
  ]
);

export const emailAnalysisRelations = relations(
  emailAnalysis,
  ({ one }) => ({
    organization: one(organization, {
      fields: [emailAnalysis.orgId],
      references: [organization.id],
    }),
    sentEmail: one(sentEmails, {
      fields: [emailAnalysis.sentEmailId],
      references: [sentEmails.id],
    }),
  })
);
