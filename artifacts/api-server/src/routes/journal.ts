import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { journalEntriesTable, usersTable } from "@workspace/db";
import { eq, and, desc, ilike, sql } from "drizzle-orm";
import {
  GetJournalEntriesQueryParams,
  CreateJournalEntryBody,
  GetJournalEntryParams,
  UpdateJournalEntryParams,
  UpdateJournalEntryBody,
  DeleteJournalEntryParams,
} from "@workspace/api-zod";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

const formatEntry = (e: typeof journalEntriesTable.$inferSelect) => ({
  id: e.id,
  title: e.title,
  body: e.body,
  dimension: e.dimension ?? null,
  createdAt: e.createdAt.toISOString(),
  updatedAt: e.updatedAt.toISOString(),
});

router.get("/journal", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = GetJournalEntriesQueryParams.safeParse(req.query);
  const dimension = parsed.success ? parsed.data.dimension : undefined;
  const search = parsed.success ? parsed.data.search : undefined;

  let query = db.select().from(journalEntriesTable)
    .where(eq(journalEntriesTable.userId, req.user!.userId))
    .$dynamic();

  if (dimension) {
    query = query.where(and(
      eq(journalEntriesTable.userId, req.user!.userId),
      eq(journalEntriesTable.dimension, dimension)
    ));
  }

  if (search) {
    query = query.where(and(
      eq(journalEntriesTable.userId, req.user!.userId),
      ilike(journalEntriesTable.title, `%${search}%`)
    ));
  }

  const entries = await query.orderBy(desc(journalEntriesTable.createdAt));
  res.json(entries.map(formatEntry));
});

router.post("/journal", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateJournalEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [entry] = await db.insert(journalEntriesTable).values({
    userId: req.user!.userId,
    title: parsed.data.title,
    body: parsed.data.body,
    dimension: parsed.data.dimension ?? null,
  }).returning();

  await db.update(usersTable).set({ points: sql`${usersTable.points} + 15` }).where(eq(usersTable.id, req.user!.userId));

  res.status(201).json(formatEntry(entry));
});

router.get("/journal/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetJournalEntryParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [entry] = await db.select().from(journalEntriesTable)
    .where(and(eq(journalEntriesTable.id, params.data.id), eq(journalEntriesTable.userId, req.user!.userId)))
    .limit(1);

  if (!entry) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }
  res.json(formatEntry(entry));
});

router.put("/journal/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateJournalEntryParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const body = UpdateJournalEntryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [entry] = await db.update(journalEntriesTable)
    .set({
      title: body.data.title,
      body: body.data.body,
      dimension: body.data.dimension ?? null,
    })
    .where(and(eq(journalEntriesTable.id, params.data.id), eq(journalEntriesTable.userId, req.user!.userId)))
    .returning();

  if (!entry) {
    res.status(404).json({ error: "Journal entry not found" });
    return;
  }
  res.json(formatEntry(entry));
});

router.delete("/journal/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteJournalEntryParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db.delete(journalEntriesTable)
    .where(and(eq(journalEntriesTable.id, params.data.id), eq(journalEntriesTable.userId, req.user!.userId)));

  res.sendStatus(204);
});

export default router;
