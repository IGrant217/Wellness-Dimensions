import { Router, type IRouter } from "express";
import https from 'https';
import { db } from "@workspace/db";
import { eventsTable, rsvpsTable, usersTable } from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";
import {
  GetEventsQueryParams,
  CreateEventBody,
  RsvpEventParams,
} from "@workspace/api-zod";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

const ENGAGE_HEADERS = {
  'Accept': 'application/json',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Referer': 'https://getinvolvedmu.maryville.edu/events',
  'Accept-Language': 'en-US,en;q=0.9'
};

function tagDimension(event: any): string {
  const text = `${event.name || ''} ${event.description || ''} ${(event.categoryNames || []).join(' ')}`.toLowerCase();
  const keywords: Record<string, string[]> = {
    Environmental: ['sustainability', 'nature', 'garden', 'outdoor', 'environment', 'green', 'earth', 'recycle'],
    Emotional: ['mental health', 'counseling', 'stress', 'mindful', 'meditation', 'wellbeing', 'support', 'anxiety'],
    Financial: ['scholarship', 'money', 'budget', 'financial', 'career', 'job', 'internship', 'aid', 'grant'],
    Social: ['social', 'mixer', 'networking', 'meetup', 'party', 'community', 'connect', 'gathering'],
    Belonging: ['diversity', 'inclusion', 'identity', 'culture', 'pride', 'heritage', 'equity', 'multicultural'],
    Purpose: ['leadership', 'volunteer', 'service', 'mission', 'goals', 'values', 'faith', 'purpose'],
    Physical: ['fitness', 'workout', 'yoga', 'sport', 'recreation', 'health', 'run', 'walk', 'gym', 'athletic'],
    Academic: ['study', 'tutor', 'workshop', 'lecture', 'research', 'academic', 'seminar', 'writing', 'library']
  };
  for (const [dimension, words] of Object.entries(keywords)) {
    if (words.some(word => text.includes(word))) return dimension;
  }
  return 'General';
}

async function fetchEngageEvents(): Promise<any[]> {
  const today = new Date().toISOString();
  const urls = [
    `https://getinvolvedmu.maryville.edu/api/discovery/event/search?endsAfter=${today}&orderByField=startsOn&orderByDirection=ascending&status=Approved&take=100&skip=0&query=`,
    `https://maryville.campuslabs.com/engage/api/discovery/event/search?endsAfter=${today}&orderByField=startsOn&orderByDirection=ascending&status=Approved&take=100&skip=0&query=`
  ];

  for (const url of urls) {
    try {
      const data = await new Promise<any>((resolve, reject) => {
        const req = https.get(url, { headers: ENGAGE_HEADERS }, (res) => {
          let body = '';
          res.on('data', chunk => body += chunk);
          res.on('end', () => {
            try { resolve(JSON.parse(body)); }
            catch { reject(new Error('Invalid JSON')); }
          });
        });
        req.on('error', reject);
        req.setTimeout(10000, () => { req.destroy(); reject(new Error('Timeout')); });
      });

      const events = data.value || data.items || [];
      if (events.length > 0) return events;
    } catch {
      continue;
    }
  }
  return [];
}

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

router.get("/events/external", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  try {
    const raw = await fetchEngageEvents();

    const events = raw.map((e: any) => ({
      id: `ext_${e.id}`,
      title: e.name || 'Untitled Event',
      description: e.description || '',
      location: e.location || 'Maryville University',
      dimension: tagDimension(e),
      eventDate: e.startsOn,
      endsOn: e.endsOn || null,
      rsvpCount: 0,
      hasRsvped: false,
      organizationName: e.organizationName || '',
      imagePath: e.imagePath || null,
      categoryNames: e.categoryNames || [],
      source: 'getinvolvedmu',
      externalUrl: `https://getinvolvedmu.maryville.edu/event/${e.id}`
    }));

    res.json({
      success: true,
      events,
      total: events.length,
      source: events.length > 0 ? 'live' : 'empty'
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      events: [],
      source: 'error'
    });
  }
});

router.get("/events/all", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const now = new Date();

    const dbEvents = await db
      .select()
      .from(eventsTable)
      .where(gte(eventsTable.eventDate, now))
      .orderBy(eventsTable.eventDate);

    const formattedDb = await Promise.all(
      dbEvents.map(async (e) => {
        const rsvps = await db.select().from(rsvpsTable).where(eq(rsvpsTable.eventId, e.id));
        return {
          id: String(e.id),
          title: e.title,
          description: e.description,
          location: e.location,
          dimension: e.dimension ?? 'General',
          eventDate: e.eventDate.toISOString(),
          endsOn: null,
          rsvpCount: rsvps.length,
          hasRsvped: rsvps.some(r => r.userId === userId),
          organizationName: 'Maryville Wellness App',
          imagePath: null,
          categoryNames: e.dimension ? [e.dimension] : [],
          source: 'local',
          externalUrl: null,
          localId: e.id,
        };
      })
    );

    let externalEvents: any[] = [];
    try {
      const raw = await fetchEngageEvents();
      externalEvents = raw.map((e: any) => ({
        id: `ext_${e.id}`,
        title: e.name || 'Untitled Event',
        description: e.description || '',
        location: e.location || 'Maryville University',
        dimension: tagDimension(e),
        eventDate: e.startsOn,
        endsOn: e.endsOn || null,
        rsvpCount: 0,
        hasRsvped: false,
        organizationName: e.organizationName || '',
        imagePath: e.imagePath || null,
        categoryNames: e.categoryNames || [],
        source: 'getinvolvedmu',
        externalUrl: `https://getinvolvedmu.maryville.edu/event/${e.id}`,
        localId: null,
      }));
    } catch {
      externalEvents = [];
    }

    const allEvents = [...formattedDb, ...externalEvents].sort(
      (a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
    );

    res.json({
      success: true,
      events: allEvents,
      total: allEvents.length,
      breakdown: {
        local: formattedDb.length,
        external: externalEvents.length
      },
      source: externalEvents.length > 0 ? 'live' : 'local_only'
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      events: []
    });
  }
});

export default router;
