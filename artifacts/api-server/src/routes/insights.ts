import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { dimensionScoresTable } from "@workspace/db";
import { eq, and, desc, gte, sql } from "drizzle-orm";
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

router.get("/insights", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.user!.userId;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  // Get current scores per dimension
  const dimensionScores = [];
  let mostActiveDimension: string | null = null;
  let maxCount = 0;
  let needsAttentionDimension: string | null = null;
  let minScore = 11;

  for (const { dimension, label, color } of DIMENSIONS) {
    const scores = await db.select().from(dimensionScoresTable)
      .where(and(eq(dimensionScoresTable.userId, userId), eq(dimensionScoresTable.dimension, dimension), gte(dimensionScoresTable.date, cutoffStr)))
      .orderBy(desc(dimensionScoresTable.date));

    const [latest] = await db.select().from(dimensionScoresTable)
      .where(and(eq(dimensionScoresTable.userId, userId), eq(dimensionScoresTable.dimension, dimension)))
      .orderBy(desc(dimensionScoresTable.date))
      .limit(1);

    const latestScore = latest?.score ?? null;

    if (scores.length > maxCount) {
      maxCount = scores.length;
      mostActiveDimension = dimension;
    }

    if (latestScore !== null && latestScore < minScore) {
      minScore = latestScore;
      needsAttentionDimension = dimension;
    }

    dimensionScores.push({ dimension, label, color, score: latestScore });
  }

  // Overall score history (daily avg of all dimensions, last 30 days)
  const allScores = await db.select().from(dimensionScoresTable)
    .where(and(eq(dimensionScoresTable.userId, userId), gte(dimensionScoresTable.date, cutoffStr)))
    .orderBy(desc(dimensionScoresTable.date));

  const dateMap: Record<string, number[]> = {};
  for (const s of allScores) {
    if (!dateMap[s.date]) dateMap[s.date] = [];
    dateMap[s.date].push(s.score);
  }

  const overallScoreHistory = Object.entries(dateMap)
    .map(([date, scores]) => ({
      date,
      score: scores.reduce((a, b) => a + b, 0) / scores.length,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Streak calculation
  const today = new Date().toISOString().split("T")[0];
  let streak = 0;
  let checkDate = new Date();
  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const found = allScores.find(s => s.date === dateStr) || 
      await db.select().from(dimensionScoresTable)
        .where(and(eq(dimensionScoresTable.userId, userId), eq(dimensionScoresTable.date, dateStr)))
        .limit(1).then(r => r[0]);
    
    if (!found) break;
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
    if (streak > 365) break;
  }

  res.json({
    dimensionScores,
    overallScoreHistory,
    mostActiveDimension,
    needsAttentionDimension,
    streak,
  });
});

router.get("/insights/streak", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.user!.userId;

  const allScores = await db.select().from(dimensionScoresTable)
    .where(eq(dimensionScoresTable.userId, userId))
    .orderBy(desc(dimensionScoresTable.date));

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let lastCheckinDate: string | null = allScores[0]?.date ?? null;

  const checkDate = new Date();
  let streak = 0;
  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const found = allScores.find(s => s.date === dateStr);
    if (!found) break;
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
    if (streak > 365) break;
  }
  currentStreak = streak;

  // Calculate longest streak
  const dates = [...new Set(allScores.map(s => s.date))].sort();
  for (let i = 0; i < dates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;
  }

  res.json({
    currentStreak,
    longestStreak,
    lastCheckinDate: lastCheckinDate ? new Date(lastCheckinDate).toISOString() : null,
  });
});

export default router;
