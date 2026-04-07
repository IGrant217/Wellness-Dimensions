import { pgTable, text, serial, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const dimensionScoresTable = pgTable("dimension_scores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  dimension: text("dimension").notNull(),
  score: integer("score").notNull(),
  date: date("date").notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDimensionScoreSchema = createInsertSchema(dimensionScoresTable).omit({ id: true, createdAt: true });
export type InsertDimensionScore = z.infer<typeof insertDimensionScoreSchema>;
export type DimensionScore = typeof dimensionScoresTable.$inferSelect;
