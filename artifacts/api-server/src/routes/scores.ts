import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { dimensionScoresTable, usersTable } from "@workspace/db";
import { eq, and, gte, desc, sql } from "drizzle-orm";
import {
  GetDimensionScoresQueryParams,
  LogDimensionScoreBody,
} from "@workspace/api-zod";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

const DIMENSIONS = [
  { dimension: "physical", label: "Physical", color: "#4CAF50" },
  { dimension: "emotional", label: "Emotional", color: "#FFC107" },
  { dimension: "social", label: "Social", color: "#E91E63" },
  { dimension: "intellectual", label: "Intellectual", color: "#2196F3" },
  { dimension: "spiritual", label: "Spiritual", color: "#9C27B0" },
  { dimension: "environmental", label: "Environmental", color: "#009688" },
  { dimension: "financial", label: "Financial", color: "#FF5722" },
  { dimension: "occupational", label: "Occupational", color: "#3F51B5" },
];

router.get("/scores", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = GetDimensionScoresQueryParams.safeParse(req.query);
  const dimension = parsed.success ? parsed.data.dimension : undefined;
  const days = parsed.success ? (parsed.data.days ?? 30) : 30;

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  let conditions = [
    eq(dimensionScoresTable.userId, req.user!.userId),
    gte(dimensionScoresTable.date, cutoffStr),
  ];

  if (dimension) {
    conditions.push(eq(dimensionScoresTable.dimension, dimension));
  }

  const scores = await db.select().from(dimensionScoresTable)
    .where(and(...conditions))
    .orderBy(desc(dimensionScoresTable.date));

  res.json(scores.map(s => ({
    id: s.id,
    dimension: s.dimension,
    score: s.score,
    date: new Date(s.date).toISOString(),
  })));
});

router.post("/scores", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = LogDimensionScoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.score < 1 || parsed.data.score > 10) {
    res.status(400).json({ error: "Score must be between 1 and 10" });
    return;
  }

  const today = new Date().toISOString().split("T")[0];
  const [score] = await db.insert(dimensionScoresTable).values({
    userId: req.user!.userId,
    dimension: parsed.data.dimension,
    score: parsed.data.score,
    date: today,
  }).returning();

  await db.update(usersTable).set({ points: sql`${usersTable.points} + 5` }).where(eq(usersTable.id, req.user!.userId));

  res.status(201).json({
    id: score.id,
    dimension: score.dimension,
    score: score.score,
    date: new Date(score.date).toISOString(),
  });
});

router.get("/scores/current", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.user!.userId;

  const result = [];
  for (const { dimension, label, color } of DIMENSIONS) {
    const [latest] = await db.select().from(dimensionScoresTable)
      .where(and(eq(dimensionScoresTable.userId, userId), eq(dimensionScoresTable.dimension, dimension)))
      .orderBy(desc(dimensionScoresTable.date))
      .limit(1);

    result.push({
      dimension,
      label,
      color,
      score: latest?.score ?? null,
    });
  }

  res.json(result);
});

export default router;
