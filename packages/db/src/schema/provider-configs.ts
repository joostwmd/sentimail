import { relations } from "drizzle-orm";
import {
  boolean,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { organization } from "./auth";

export const providerConfig = pgTable(
  "provider_configs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    webhookSecretRef: text("webhook_secret_ref"),
    apiKeyRef: text("api_key_ref"),
    defaultFrom: text("default_from"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("provider_configs_org_id_provider_uidx").on(
      table.orgId,
      table.provider,
    ),
  ],
);

export const providerConfigRelations = relations(providerConfig, ({ one }) => ({
  organization: one(organization, {
    fields: [providerConfig.orgId],
    references: [organization.id],
  }),
}));
