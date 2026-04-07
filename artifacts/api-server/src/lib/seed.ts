import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import {
  usersTable,
  postsTable,
  reactionsTable,
  journalEntriesTable,
  dimensionScoresTable,
  eventsTable,
  rsvpsTable,
  badgesTable,
  userBadgesTable,
} from "@workspace/db";
import { logger } from "./logger";

const DIMENSIONS = [
  "physical",
  "emotional",
  "social",
  "intellectual",
  "spiritual",
  "environmental",
  "financial",
  "occupational",
];

export async function seedIfEmpty() {
  try {
    const existing = await db.select().from(usersTable).limit(1);
    if (existing.length > 0) {
      logger.info("Database already seeded, skipping");
      return;
    }

    logger.info("Seeding database with sample data...");

    // Seed badges
    const [badge1, badge2, badge3, badge4, badge5] = await db.insert(badgesTable).values([
      { name: "First Steps", description: "Completed your first wellness check-in", emoji: "🌱" },
      { name: "Week Warrior", description: "Logged wellness scores 7 days in a row", emoji: "⚡" },
      { name: "Journal Keeper", description: "Wrote 5 journal entries", emoji: "📖" },
      { name: "Social Butterfly", description: "Reacted to 10 community posts", emoji: "🦋" },
      { name: "Event Goer", description: "RSVPed to a campus wellness event", emoji: "🎉" },
    ]).returning();

    // Seed users
    const passwordHash = await bcrypt.hash("password123", 10);
    const [user1, user2, user3, user4, user5] = await db.insert(usersTable).values([
      { name: "Demo User", email: "demo@maryville.edu", passwordHash, school: "Maryville University", avatarUrl: null, points: 1250 },
      { name: "Kai Nguyen", email: "kai@berkeley.edu", passwordHash, school: "UC Berkeley", avatarUrl: null, points: 2100 },
      { name: "Alex Rivera", email: "alex@stanford.edu", passwordHash, school: "Stanford University", avatarUrl: null, points: 1850 },
      { name: "Maya Chen", email: "maya@maryville.edu", passwordHash, school: "Maryville University", avatarUrl: null, points: 1600 },
      { name: "Jordan Taylor", email: "jordan@maryville.edu", passwordHash, school: "Maryville University", avatarUrl: null, points: 980 },
    ]).returning();

    // Seed badges for users
    await db.insert(userBadgesTable).values([
      { userId: user1.id, badgeId: badge1.id },
      { userId: user1.id, badgeId: badge2.id },
      { userId: user1.id, badgeId: badge3.id },
      { userId: user2.id, badgeId: badge1.id },
      { userId: user2.id, badgeId: badge4.id },
      { userId: user3.id, badgeId: badge1.id },
      { userId: user3.id, badgeId: badge5.id },
    ]);

    // Seed posts (feed + community)
    const now = new Date();
    const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);

    const [post1, post2, post3, post4, post5, post6] = await db.insert(postsTable).values([
      {
        userId: user2.id,
        content: "Just signed up for the campus meditation circle this Thursday. Anyone else going? It's been a rough week and I could really use some mindfulness time.",
        postType: "Campus event",
        dimension: "spiritual",
        source: "feed",
        createdAt: daysAgo(39),
      },
      {
        userId: user3.id,
        content: "Feeling genuinely good today for the first time in weeks. Small wins matter — I got through all my readings, went for a walk, and actually called my mom.",
        postType: "Mood update",
        dimension: "emotional",
        source: "feed",
        createdAt: daysAgo(25),
      },
      {
        userId: user4.id,
        content: "Finally took a 20-min walk between classes today. The campus garden is so peaceful this time of year. Highly recommend if you need a mental break.",
        postType: "Went outside",
        dimension: "physical",
        source: "feed",
        createdAt: daysAgo(12),
      },
      {
        userId: user5.id,
        content: "Anyone else using the new student financial wellness resources? The budgeting workshop last week actually changed how I think about my spending.",
        postType: "Resource share",
        dimension: "financial",
        source: "community",
        createdAt: daysAgo(5),
      },
      {
        userId: user2.id,
        content: "Study groups are underrated for intellectual wellness. Just had a 2-hour deep dive into environmental philosophy with my cohort. My brain hurts in the best way.",
        postType: "Academic share",
        dimension: "intellectual",
        source: "community",
        createdAt: daysAgo(3),
      },
      {
        userId: user3.id,
        content: "Reminder: the campus counseling center has walk-in hours every Tuesday. No appointment needed. Taking care of your emotional health is not optional.",
        postType: "Wellness tip",
        dimension: "emotional",
        source: "community",
        createdAt: daysAgo(1),
      },
    ]).returning();

    // Seed reactions
    await db.insert(reactionsTable).values([
      { postId: post1.id, userId: user3.id, emoji: "🌟" },
      { postId: post1.id, userId: user4.id, emoji: "🌟" },
      { postId: post1.id, userId: user5.id, emoji: "🌿" },
      { postId: post1.id, userId: user1.id, emoji: "💧" },
      { postId: post2.id, userId: user2.id, emoji: "🌟" },
      { postId: post2.id, userId: user4.id, emoji: "🌟" },
      { postId: post2.id, userId: user5.id, emoji: "🌟" },
      { postId: post2.id, userId: user1.id, emoji: "🌿" },
      { postId: post3.id, userId: user2.id, emoji: "🌿" },
      { postId: post3.id, userId: user5.id, emoji: "🌟" },
      { postId: post4.id, userId: user1.id, emoji: "🌟" },
      { postId: post4.id, userId: user3.id, emoji: "💧" },
      { postId: post5.id, userId: user4.id, emoji: "🌟" },
      { postId: post5.id, userId: user1.id, emoji: "🌿" },
      { postId: post6.id, userId: user2.id, emoji: "🌟" },
      { postId: post6.id, userId: user5.id, emoji: "💧" },
    ]);

    // Seed journal entries for demo user
    await db.insert(journalEntriesTable).values([
      {
        userId: user1.id,
        title: "Starting my wellness journey",
        body: "Today I decided to be more intentional about my wellbeing. I downloaded this app and I'm going to try to check in every day across all 8 dimensions.",
        dimension: "emotional",
        createdAt: daysAgo(14),
      },
      {
        userId: user1.id,
        title: "Tough day but I showed up",
        body: "Had a really hard exam today. Didn't do as well as I hoped. But I went to the gym anyway and that helped clear my head. Small wins.",
        dimension: "physical",
        createdAt: daysAgo(7),
      },
      {
        userId: user1.id,
        title: "Gratitude practice working",
        body: "I've been doing 5 minutes of gratitude journaling each morning for a week now. I genuinely feel less anxious. My spiritual wellness score is up.",
        dimension: "spiritual",
        createdAt: daysAgo(3),
      },
    ]);

    // Seed dimension scores for demo user (past 30 days)
    const scoreEntries = [];
    for (let i = 30; i >= 0; i--) {
      const dateObj = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = dateObj.toISOString().split("T")[0];
      if (Math.random() > 0.3) {
        const dim = DIMENSIONS[Math.floor(Math.random() * DIMENSIONS.length)];
        scoreEntries.push({
          userId: user1.id,
          dimension: dim,
          score: Math.floor(Math.random() * 4) + 5,
          date: dateStr,
        });
      }
    }

    // Always add one of each dimension recently
    for (const dim of DIMENSIONS) {
      const dateObj = new Date(now.getTime() - Math.floor(Math.random() * 5) * 24 * 60 * 60 * 1000);
      scoreEntries.push({
        userId: user1.id,
        dimension: dim,
        score: Math.floor(Math.random() * 4) + 5,
        date: dateObj.toISOString().split("T")[0],
      });
    }
    await db.insert(dimensionScoresTable).values(scoreEntries);

    // Seed events
    const futureDay = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
    const [event1, event2, event3] = await db.insert(eventsTable).values([
      {
        title: "Morning Yoga in the Quad",
        description: "Start your day with a free outdoor yoga session open to all students. Bring a mat or blanket! Instructor: Sarah Kim, certified yoga teacher.",
        location: "University Quad, South Lawn",
        dimension: "physical",
        eventDate: futureDay(3),
      },
      {
        title: "Financial Wellness Workshop",
        description: "Learn practical budgeting strategies, understand student loans, and discover campus financial resources. Free lunch provided.",
        location: "Student Union Room 201",
        dimension: "financial",
        eventDate: futureDay(7),
      },
      {
        title: "Meditation & Mindfulness Circle",
        description: "A guided meditation session for stress relief and mental clarity. No experience necessary. Come as you are.",
        location: "Wellness Center, Room 105",
        dimension: "spiritual",
        eventDate: futureDay(10),
      },
      {
        title: "Community Garden Planting Day",
        description: "Help plant the spring garden! Learn about sustainable living, get your hands dirty, and connect with fellow students who care about the environment.",
        location: "Community Garden, Building D",
        dimension: "environmental",
        eventDate: futureDay(14),
      },
    ]).returning();

    // RSVP demo user to first event
    await db.insert(rsvpsTable).values([
      { eventId: event1.id, userId: user1.id },
      { eventId: event1.id, userId: user2.id },
      { eventId: event2.id, userId: user3.id },
      { eventId: event3.id, userId: user4.id },
      { eventId: event3.id, userId: user5.id },
    ]);

    // Update user points for demo user
    await db.update(usersTable).set({ points: 1250 }).where(
      (await import("drizzle-orm")).eq(usersTable.id, user1.id)
    );

    logger.info("Database seeded successfully");
  } catch (err) {
    logger.error({ err }, "Failed to seed database");
  }
}
