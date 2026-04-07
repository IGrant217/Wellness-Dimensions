import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { postsTable, reactionsTable, usersTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  GetFeedPostsQueryParams,
  CreateFeedPostBody,
  ReactToFeedPostParams,
  ReactToFeedPostBody,
} from "@workspace/api-zod";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

async function formatPost(post: typeof postsTable.$inferSelect, currentUserId: number) {
  const author = await db.select().from(usersTable).where(eq(usersTable.id, post.userId)).limit(1);
  const reactions = await db.select().from(reactionsTable).where(eq(reactionsTable.postId, post.id));

  const reactionMap: Record<string, number> = {};
  let hasReacted = false;
  for (const r of reactions) {
    reactionMap[r.emoji] = (reactionMap[r.emoji] || 0) + 1;
    if (r.userId === currentUserId) hasReacted = true;
  }

  const reactionCounts = Object.entries(reactionMap).map(([emoji, count]) => ({ emoji, count }));
  const totalVibes = reactions.length;

  return {
    id: post.id,
    userId: post.userId,
    userName: author[0]?.name ?? "Unknown",
    userAvatarUrl: author[0]?.avatarUrl ?? null,
    userSchool: author[0]?.school ?? "Unknown",
    content: post.content,
    postType: post.postType,
    dimension: post.dimension ?? null,
    source: post.source as "feed" | "community",
    reactions: reactionCounts,
    totalVibes,
    hasReacted,
    createdAt: post.createdAt.toISOString(),
  };
}

router.get("/feed/posts", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = GetFeedPostsQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const offset = parsed.success ? (parsed.data.offset ?? 0) : 0;

  const posts = await db.select().from(postsTable)
    .where(eq(postsTable.source, "feed"))
    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const formatted = await Promise.all(posts.map(p => formatPost(p, req.user!.userId)));
  res.json(formatted);
});

router.post("/feed/posts", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateFeedPostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [post] = await db.insert(postsTable).values({
    userId: req.user!.userId,
    content: parsed.data.content,
    postType: parsed.data.postType,
    dimension: parsed.data.dimension ?? null,
    source: "feed",
  }).returning();

  // Award points
  await db.update(usersTable).set({
    points: sql`${usersTable.points} + 10`,
  }).where(eq(usersTable.id, req.user!.userId));

  const formatted = await formatPost(post, req.user!.userId);
  res.status(201).json(formatted);
});

router.post("/feed/posts/:id/react", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ReactToFeedPostParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid post id" });
    return;
  }

  const body = ReactToFeedPostBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const postId = params.data.id;
  const userId = req.user!.userId;
  const emoji = body.data.emoji;

  const existing = await db.select().from(reactionsTable)
    .where(and(eq(reactionsTable.postId, postId), eq(reactionsTable.userId, userId), eq(reactionsTable.emoji, emoji)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(reactionsTable).where(and(
      eq(reactionsTable.postId, postId),
      eq(reactionsTable.userId, userId),
      eq(reactionsTable.emoji, emoji)
    ));
  } else {
    await db.insert(reactionsTable).values({ postId, userId, emoji });
    await db.update(usersTable).set({ points: sql`${usersTable.points} + 2` }).where(eq(usersTable.id, userId));
  }

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId)).limit(1);
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  const formatted = await formatPost(post, userId);
  res.json(formatted);
});

router.get("/feed/stories", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const users = await db.select().from(usersTable)
    .where(sql`${usersTable.id} != ${req.user!.userId}`)
    .limit(10);

  const stories = users.map(u => ({
    id: u.id,
    name: u.name,
    avatarUrl: u.avatarUrl ?? null,
  }));
  res.json(stories);
});

export default router;
