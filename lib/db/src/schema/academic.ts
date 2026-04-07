import { pgTable, integer, text, timestamp, real, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const deadlinesTable = pgTable("deadlines", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  assignmentName: text("assignment_name").notNull(),
  courseCode: text("course_code").notNull(),
  dueDate: text("due_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const classesTable = pgTable("classes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  courseName: text("course_name").notNull(),
  courseCode: text("course_code").notNull(),
  room: text("room").notNull(),
  days: text("days").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  color: text("color").notNull().default("#C8102E"),
});

export const studySessionsTable = pgTable("study_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  subject: text("subject").notNull(),
  sessionType: text("session_type").notNull().default("Solo Study"),
  durationMinutes: integer("duration_minutes").notNull(),
  focusRating: real("focus_rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDeadlineSchema = createInsertSchema(deadlinesTable).omit({ id: true, userId: true, createdAt: true });
export type InsertDeadline = z.infer<typeof insertDeadlineSchema>;
export type Deadline = typeof deadlinesTable.$inferSelect;

export const insertClassSchema = createInsertSchema(classesTable).omit({ id: true, userId: true });
export type InsertClass = z.infer<typeof insertClassSchema>;
export type Class = typeof classesTable.$inferSelect;

export const insertStudySessionSchema = createInsertSchema(studySessionsTable).omit({ id: true, userId: true, createdAt: true });
export type InsertStudySession = z.infer<typeof insertStudySessionSchema>;
export type StudySession = typeof studySessionsTable.$inferSelect;
