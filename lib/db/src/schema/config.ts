import { pgTable, integer, text, serial } from "drizzle-orm/pg-core";

export const dimensionConfigsTable = pgTable("dimension_configs", {
  id: serial("id").primaryKey(),
  dimension: text("dimension").notNull().unique(),
  label: text("label").notNull(),
  emoji: text("emoji").notNull(),
  color: text("color").notNull(),
  description: text("description").notNull(),
  lowLabel: text("low_label").notNull(),
  highLabel: text("high_label").notNull(),
  tips: text("tips").notNull(),
  feedTip: text("feed_tip").notNull(),
});

export type DimensionConfig = typeof dimensionConfigsTable.$inferSelect;

export const academicResourcesTable = pgTable("academic_resources", {
  id: serial("id").primaryKey(),
  icon: text("icon").notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  url: text("url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export type AcademicResource = typeof academicResourcesTable.$inferSelect;
