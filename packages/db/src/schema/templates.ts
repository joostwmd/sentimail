import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { organization } from "./auth";

export const templates = pgTable(
  "templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerTemplateId: text("provider_template_id").notNull(),
    name: text("name").notNull(),
    alias: text("alias"),
    isActive: boolean("is_active").default(true).notNull(),
    variables: jsonb("variables").$type<
      Array<{ key: string; type: string; fallbackValue?: string | number | null }>
    >(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    syncedAt: timestamp("synced_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("templates_org_id_provider_provider_template_id_uidx").on(
      table.orgId,
      table.provider,
      table.providerTemplateId,
    ),
    index("templates_org_id_provider_idx").on(table.orgId, table.provider),
  ],
);

export const templateRelations = relations(templates, ({ one }) => ({
  organization: one(organization, {
    fields: [templates.orgId],
    references: [organization.id],
  }),
}));
