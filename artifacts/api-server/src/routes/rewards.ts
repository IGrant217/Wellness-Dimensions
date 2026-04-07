import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, badgesTable, userBadgesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

function getLevel(points: number): { level: number; levelName: string; pointsToNextLevel: number; levelProgress: number } {
  const levels = [
    { level: 1, name: "Seedling", threshold: 0 },
    { level: 2, name: "Sprout", threshold: 200 },
    { level: 3, name: "Bloomer", threshold: 500 },
    { level: 4, name: "Flourisher", threshold: 1000 },
    { level: 5, name: "Wellness Champion", threshold: 2000 },
    { level: 6, name: "Wellness Master", threshold: 5000 },
  ];

  let currentLevelIndex = 0;

  for (let i = 0; i < levels.length; i++) {
    if (points >= levels[i].threshold) {
      currentLevelIndex = i;
    }
  }

  const currentLevel = levels[currentLevelIndex]!;
  const isMaxLevel = currentLevelIndex === levels.length - 1;
  const nextThreshold = isMaxLevel ? currentLevel.threshold + 5000 : levels[currentLevelIndex + 1]!.threshold;
  const levelFloor = currentLevel.threshold;
  const levelRange = nextThreshold - levelFloor;
  const levelProgress = isMaxLevel ? 100 : Math.min(100, Math.round(((points - levelFloor) / levelRange) * 100));

  return {
    level: currentLevel.level,
    levelName: currentLevel.name,
    pointsToNextLevel: Math.max(0, nextThreshold - points),
    levelProgress,
  };
}

router.get("/rewards", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const userBadgesResult = await db.select().from(userBadgesTable)
    .where(eq(userBadgesTable.userId, req.user!.userId))
    .orderBy(desc(userBadgesTable.earnedAt));

  const badges = await Promise.all(userBadgesResult.map(async (ub) => {
    const [badge] = await db.select().from(badgesTable).where(eq(badgesTable.id, ub.badgeId)).limit(1);
    return {
      id: badge.id,
      name: badge.name,
      description: badge.description,
      emoji: badge.emoji,
      earnedAt: ub.earnedAt.toISOString(),
    };
  }));

  const { level, levelName, pointsToNextLevel, levelProgress } = getLevel(user.points);

  res.json({
    points: user.points,
    level,
    levelName,
    pointsToNextLevel,
    levelProgress,
    badges,
  });
});

router.get("/rewards/leaderboard", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const users = await db.select().from(usersTable)
    .orderBy(desc(usersTable.points))
    .limit(10);

  const leaderboard = users.map((u, i) => ({
    rank: i + 1,
    userId: u.id,
    name: u.name,
    avatarUrl: u.avatarUrl ?? null,
    school: u.school,
    points: u.points,
  }));

  res.json(leaderboard);
});

export default router;
