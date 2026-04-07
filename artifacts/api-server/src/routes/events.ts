import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { eventsTable, rsvpsTable, usersTable } from "@workspace/db";
import { eq, and, gte, desc, sql } from "drizzle-orm";
import {
  GetEventsQueryParams,
  CreateEventBody,
  RsvpEventParams,
} from "@workspace/api-zod";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

async function formatEvent(event: typeof eventsTable.$inferSelect, userId: number) {
  const rsvps = await db.select().from(rsvpsTable).where(eq(rsvpsTable.eventId, event.id));
  const hasRsvped = rsvps.some(r => r.userId === userId);
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    dimension: event.dimension ?? null,
    eventDate: event.eventDate.toISOString(),
    rsvpCount: rsvps.length,
    hasRsvped,
  };
}

router.get("/events", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = GetEventsQueryParams.safeParse(req.query);
  const dimension = parsed.success ? parsed.data.dimension : undefined;
  const upcoming = parsed.success ? parsed.data.upcoming : undefined;

  let events = await db.select().from(eventsTable).orderBy(eventsTable.eventDate);

  if (dimension) {
    events = events.filter(e => e.dimension === dimension);
  }

  if (upcoming === true) {
    const now = new Date();
    events = events.filter(e => e.eventDate >= now);
  }

  const formatted = await Promise.all(events.map(e => formatEvent(e, req.user!.userId)));
  res.json(formatted);
});

router.post("/events", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [event] = await db.insert(eventsTable).values({
    title: parsed.data.title,
    description: parsed.data.description,
    location: parsed.data.location,
    dimension: parsed.data.dimension ?? null,
    eventDate: new Date(parsed.data.eventDate),
  }).returning();

  const formatted = await formatEvent(event, req.user!.userId);
  res.status(201).json(formatted);
});

router.post("/events/:id/rsvp", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = RsvpEventParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid event id" });
    return;
  }

  const eventId = params.data.id;
  const userId = req.user!.userId;

  const existing = await db.select().from(rsvpsTable)
    .where(and(eq(rsvpsTable.eventId, eventId), eq(rsvpsTable.userId, userId)))
    .limit(1);

  let rsvped: boolean;
  if (existing.length > 0) {
    await db.delete(rsvpsTable).where(and(eq(rsvpsTable.eventId, eventId), eq(rsvpsTable.userId, userId)));
    rsvped = false;
  } else {
    await db.insert(rsvpsTable).values({ eventId, userId });
    await db.update(usersTable).set({ points: sql`${usersTable.points} + 10` }).where(eq(usersTable.id, userId));
    rsvped = true;
  }

  const rsvps = await db.select().from(rsvpsTable).where(eq(rsvpsTable.eventId, eventId));
  res.json({ rsvped, rsvpCount: rsvps.length });
});

export default router;
