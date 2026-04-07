import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { deadlinesTable, classesTable, studySessionsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { eq, and, desc } from "drizzle-orm";
import type { Response } from "express";

const router: IRouter = Router();

// ─── DEADLINES ──────────────────────────────────────────────────────────────

router.get("/academic/deadlines", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const rows = await db.select().from(deadlinesTable).where(eq(deadlinesTable.userId, userId)).orderBy(deadlinesTable.dueDate);
  res.json(rows);
});

router.post("/academic/deadlines", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const { assignmentName, courseCode, dueDate } = req.body as {
    assignmentName: string;
    courseCode: string;
    dueDate: string;
  };
  if (!assignmentName || !courseCode || !dueDate) {
    res.status(400).json({ error: "assignmentName, courseCode, and dueDate are required" });
    return;
  }
  const [row] = await db.insert(deadlinesTable).values({ userId, assignmentName, courseCode, dueDate }).returning();
  res.status(201).json(row);
});

router.delete("/academic/deadlines/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const id = Number(req.params["id"]);
  await db.delete(deadlinesTable).where(and(eq(deadlinesTable.id, id), eq(deadlinesTable.userId, userId)));
  res.json({ deleted: true });
});

// ─── CLASSES ─────────────────────────────────────────────────────────────────

router.get("/academic/classes", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const rows = await db.select().from(classesTable).where(eq(classesTable.userId, userId)).orderBy(classesTable.startTime);
  res.json(rows);
});

router.post("/academic/classes", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const { courseName, courseCode, room, days, startTime, endTime, color } = req.body as {
    courseName: string;
    courseCode: string;
    room: string;
    days: string;
    startTime: string;
    endTime: string;
    color?: string;
  };
  if (!courseName || !courseCode || !room || !days || !startTime || !endTime) {
    res.status(400).json({ error: "All class fields are required" });
    return;
  }
  const [row] = await db.insert(classesTable).values({
    userId, courseName, courseCode, room, days, startTime, endTime,
    color: color ?? "#C8102E",
  }).returning();
  res.status(201).json(row);
});

router.put("/academic/classes/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const id = Number(req.params["id"]);
  const { courseName, courseCode, room, days, startTime, endTime, color } = req.body as Partial<{
    courseName: string;
    courseCode: string;
    room: string;
    days: string;
    startTime: string;
    endTime: string;
    color: string;
  }>;
  const [row] = await db.update(classesTable)
    .set({ courseName, courseCode, room, days, startTime, endTime, color })
    .where(and(eq(classesTable.id, id), eq(classesTable.userId, userId)))
    .returning();
  if (!row) { res.status(404).json({ error: "Class not found" }); return; }
  res.json(row);
});

router.delete("/academic/classes/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const id = Number(req.params["id"]);
  await db.delete(classesTable).where(and(eq(classesTable.id, id), eq(classesTable.userId, userId)));
  res.json({ deleted: true });
});

// ─── STUDY SESSIONS ──────────────────────────────────────────────────────────

router.get("/academic/study-sessions", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const rows = await db.select().from(studySessionsTable)
    .where(eq(studySessionsTable.userId, userId))
    .orderBy(desc(studySessionsTable.createdAt))
    .limit(20);
  res.json(rows);
});

router.post("/academic/study-sessions", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const { subject, sessionType, durationMinutes, focusRating } = req.body as {
    subject: string;
    sessionType?: string;
    durationMinutes: number;
    focusRating: number;
  };
  if (!subject || durationMinutes === undefined || focusRating === undefined) {
    res.status(400).json({ error: "subject, durationMinutes, and focusRating are required" });
    return;
  }
  const [row] = await db.insert(studySessionsTable).values({
    userId, subject,
    sessionType: sessionType ?? "Solo Study",
    durationMinutes,
    focusRating,
  }).returning();
  res.status(201).json(row);
});

// ─── STATS ───────────────────────────────────────────────────────────────────

router.get("/academic/stats", requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const sessions = await db.select().from(studySessionsTable)
    .where(eq(studySessionsTable.userId, userId));

  const thisWeekSessions = sessions.filter(s => new Date(s.createdAt) >= oneWeekAgo);
  const totalMinutes = thisWeekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const sessionCount = thisWeekSessions.length;
  const avgFocus = sessionCount > 0
    ? Math.round((thisWeekSessions.reduce((sum, s) => sum + s.focusRating, 0) / sessionCount) * 10) / 10
    : 0;

  res.json({ totalMinutes, sessionCount, avgFocus });
});

export default router;
