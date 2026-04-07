import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { eq } from "drizzle-orm";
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
  deadlinesTable,
  classesTable,
  studySessionsTable,
  dimensionConfigsTable,
  academicResourcesTable,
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

    if (existing.length === 0) {
      await seedAll();
    } else {
      await seedAcademicIfEmpty(existing[0].id);
      await seedConfigIfEmpty();
      logger.info("Database already seeded, skipping main seed");
    }
  } catch (err) {
    logger.error({ err }, "Failed to seed database");
  }
}

async function seedConfigIfEmpty() {
  const existing = await db.select().from(dimensionConfigsTable).limit(1);
  if (existing.length > 0) return;

  logger.info("Seeding dimension_configs and academic_resources tables...");

  await db.insert(dimensionConfigsTable).values([
    {
      dimension: "physical",
      label: "Physical",
      emoji: "💪",
      color: "#C8102E",
      description: "Physical wellness encompasses regular physical activity, proper nutrition, adequate sleep, and avoiding harmful habits.",
      lowLabel: "Sedentary",
      highLabel: "Very Active",
      tips: JSON.stringify(["Aim for 30 minutes of moderate exercise daily", "Stay hydrated — drink at least 8 cups of water", "Prioritize 7–9 hours of quality sleep each night", "Take walking breaks between study sessions"]),
      feedTip: "Log a quick workout or walk to boost your Physical score today.",
    },
    {
      dimension: "emotional",
      label: "Emotional",
      emoji: "💛",
      color: "#F59E0B",
      description: "Emotional wellness is the ability to successfully handle life's stresses and adapt to change and difficult times.",
      lowLabel: "Struggling",
      highLabel: "Thriving",
      tips: JSON.stringify(["Practice daily gratitude — write down 3 things you're thankful for", "Reach out to a friend or counselor when feeling overwhelmed", "Use mindfulness apps like Headspace or Calm", "Name your emotions — labeling feelings reduces their intensity"]),
      feedTip: "Take 5 minutes to journal how you're feeling right now.",
    },
    {
      dimension: "social",
      label: "Social",
      emoji: "🤝",
      color: "#10B981",
      description: "Social wellness involves having healthy relationships and social interactions, a sense of belonging, and a support system.",
      lowLabel: "Isolated",
      highLabel: "Well-Connected",
      tips: JSON.stringify(["Join at least one campus club or organization", "Schedule regular check-ins with friends or family", "Volunteer in your campus or local community", "Practice active listening during conversations"]),
      feedTip: "Reach out to a classmate or friend you haven't talked to in a while.",
    },
    {
      dimension: "intellectual",
      label: "Intellectual",
      emoji: "🧠",
      color: "#6366F1",
      description: "Intellectual wellness means engaging in creative and stimulating mental activities and expanding your knowledge and skills.",
      lowLabel: "Disengaged",
      highLabel: "Highly Curious",
      tips: JSON.stringify(["Read for pleasure — even 20 minutes a day makes a difference", "Attend a lecture, workshop, or campus event outside your major", "Try a new skill like coding, painting, or a musical instrument", "Engage in thoughtful discussions and debate ideas"]),
      feedTip: "Read an article or watch a talk on a topic outside your coursework.",
    },
    {
      dimension: "spiritual",
      label: "Spiritual",
      emoji: "🌿",
      color: "#8B5CF6",
      description: "Spiritual wellness is about having a sense of purpose and meaning, whether through religion, nature, art, or personal values.",
      lowLabel: "Adrift",
      highLabel: "Purpose-Driven",
      tips: JSON.stringify(["Spend time in nature — even a short walk outside helps", "Reflect on your core values and whether your daily actions align", "Meditate or pray for 10 minutes each morning", "Practice acts of kindness and giving back to your community"]),
      feedTip: "Spend 10 minutes in quiet reflection or nature today.",
    },
    {
      dimension: "environmental",
      label: "Environmental",
      emoji: "🌍",
      color: "#059669",
      description: "Environmental wellness means living in harmony with your surroundings and taking care of the planet.",
      lowLabel: "Disconnected",
      highLabel: "Eco-Conscious",
      tips: JSON.stringify(["Reduce single-use plastic — carry a reusable bottle and bag", "Walk, bike, or take public transport when possible", "Keep your living and study space clean and organized", "Learn about sustainability and campus green initiatives"]),
      feedTip: "Do one small eco-friendly action today — recycle, walk, or unplug.",
    },
    {
      dimension: "financial",
      label: "Financial",
      emoji: "💰",
      color: "#D97706",
      description: "Financial wellness is the ability to manage your financial resources effectively to reduce stress and achieve your goals.",
      lowLabel: "Stressed",
      highLabel: "Secure",
      tips: JSON.stringify(["Create a monthly budget and track your spending", "Build an emergency fund — even small amounts add up", "Explore scholarships, grants, and campus financial aid", "Avoid high-interest debt — pay off credit cards monthly"]),
      feedTip: "Review your budget or check for a scholarship opportunity today.",
    },
    {
      dimension: "occupational",
      label: "Occupational",
      emoji: "🎯",
      color: "#0EA5E9",
      description: "Occupational wellness means finding personal satisfaction and enrichment in your work or studies and building toward your career goals.",
      lowLabel: "Unmotivated",
      highLabel: "Fulfilled",
      tips: JSON.stringify(["Set clear, measurable goals for your academic and career path", "Visit the campus career center for resume help and job leads", "Seek internships, research opportunities, and part-time work", "Find a mentor in your field of interest"]),
      feedTip: "Update your resume or reach out to a mentor in your career field.",
    },
  ]);

  await db.insert(academicResourcesTable).values([
    { icon: "📖", title: "Canvas", subtitle: "Coursework & assignments", url: "https://community.maryville.edu/s/topic/0TO8X000000KAHvWAO/canvas", sortOrder: 1 },
    { icon: "🌐", title: "Tutor.com", subtitle: "24/7 academic support", url: "https://leo.tutor.com/auth/login", sortOrder: 2 },
    { icon: "👥", title: "Get Involved", subtitle: "Clubs & organizations", url: "https://getinvolvedmu.maryville.edu/", sortOrder: 3 },
    { icon: "🔒", title: "Okta Login", subtitle: "Single sign-on portal", url: "https://maryville.okta.com/", sortOrder: 4 },
  ]);

  logger.info("Config tables seeded successfully");
}

async function seedAcademicIfEmpty(userId: number) {
  const existingDeadlines = await db.select().from(deadlinesTable).where(eq(deadlinesTable.userId, userId)).limit(1);
  if (existingDeadlines.length > 0) return;

  logger.info("Seeding academic tables...");

  const now = new Date();
  const futureDay = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return d.toISOString().split("T")[0];
  };

  await db.insert(deadlinesTable).values([
    { userId, assignmentName: "Research Paper", courseCode: "PSY 301", dueDate: futureDay(14) },
    { userId, assignmentName: "Midterm Exam", courseCode: "BIO 201", dueDate: futureDay(21) },
    { userId, assignmentName: "Group Presentation", courseCode: "CS 101", dueDate: futureDay(5) },
  ]);

  await db.insert(classesTable).values([
    { userId, courseName: "Psychology", courseCode: "PSY 101", room: "Walker Hall 205", days: "Monday,Wednesday", startTime: "09:00", endTime: "10:00", color: "#C8102E" },
    { userId, courseName: "Computer Science", courseCode: "CS 101", room: "Tech Center 112", days: "Tuesday,Thursday", startTime: "11:00", endTime: "12:00", color: "#374151" },
    { userId, courseName: "Biology", courseCode: "BIO 201", room: "Science Hall 310", days: "Monday,Wednesday,Friday", startTime: "14:00", endTime: "15:00", color: "#2196F3" },
  ]);

  const pastDay = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return d;
  };

  await db.insert(studySessionsTable).values([
    { userId, subject: "Psychology 101", sessionType: "Solo Study", durationMinutes: 45, focusRating: 4, createdAt: pastDay(0) },
    { userId, subject: "Computer Science", sessionType: "Assignment Work", durationMinutes: 90, focusRating: 5, createdAt: pastDay(1) },
    { userId, subject: "Biology", sessionType: "Group Study", durationMinutes: 60, focusRating: 3.5, createdAt: pastDay(3) },
  ]);

  logger.info("Academic tables seeded successfully");
}

async function seedAll() {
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

  // Seed reactions (using actual emoji glyphs, matching frontend expectations)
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
  const scoreEntries: { userId: number; dimension: string; score: number; date: string }[] = [];
  for (let i = 30; i >= 0; i--) {
    const dateObj = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = dateObj.toISOString().split("T")[0] ?? "";
    if (Math.random() > 0.3) {
      const dim = DIMENSIONS[Math.floor(Math.random() * DIMENSIONS.length)] ?? "physical";
      scoreEntries.push({ userId: user1.id, dimension: dim, score: Math.floor(Math.random() * 4) + 5, date: dateStr });
    }
  }

  // Always add one of each dimension recently
  for (const dim of DIMENSIONS) {
    const dateObj = new Date(now.getTime() - Math.floor(Math.random() * 5) * 24 * 60 * 60 * 1000);
    scoreEntries.push({
      userId: user1.id,
      dimension: dim,
      score: Math.floor(Math.random() * 4) + 5,
      date: dateObj.toISOString().split("T")[0] ?? "",
    });
  }
  await db.insert(dimensionScoresTable).values(scoreEntries);

  // Seed events
  const futureDay = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
  const [event1, , event3] = await db.insert(eventsTable).values([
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
    { eventId: event3.id, userId: user4.id },
    { eventId: event3.id, userId: user5.id },
  ]);

  // Update user points for demo user
  await db.update(usersTable).set({ points: 1250 }).where(eq(usersTable.id, user1.id));

  // Seed academic data for demo user
  const futureDayStr = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return d.toISOString().split("T")[0];
  };

  await db.insert(deadlinesTable).values([
    { userId: user1.id, assignmentName: "Research Paper", courseCode: "PSY 301", dueDate: futureDayStr(14) },
    { userId: user1.id, assignmentName: "Midterm Exam", courseCode: "BIO 201", dueDate: futureDayStr(21) },
    { userId: user1.id, assignmentName: "Group Presentation", courseCode: "CS 101", dueDate: futureDayStr(5) },
  ]);

  await db.insert(classesTable).values([
    { userId: user1.id, courseName: "Psychology", courseCode: "PSY 101", room: "Walker Hall 205", days: "Monday,Wednesday", startTime: "09:00", endTime: "10:00", color: "#C8102E" },
    { userId: user1.id, courseName: "Computer Science", courseCode: "CS 101", room: "Tech Center 112", days: "Tuesday,Thursday", startTime: "11:00", endTime: "12:00", color: "#374151" },
    { userId: user1.id, courseName: "Biology", courseCode: "BIO 201", room: "Science Hall 310", days: "Monday,Wednesday,Friday", startTime: "14:00", endTime: "15:00", color: "#2196F3" },
  ]);

  await db.insert(studySessionsTable).values([
    { userId: user1.id, subject: "Psychology 101", sessionType: "Solo Study", durationMinutes: 45, focusRating: 4, createdAt: daysAgo(0) },
    { userId: user1.id, subject: "Computer Science", sessionType: "Assignment Work", durationMinutes: 90, focusRating: 5, createdAt: daysAgo(1) },
    { userId: user1.id, subject: "Biology", sessionType: "Group Study", durationMinutes: 60, focusRating: 3.5, createdAt: daysAgo(3) },
  ]);

  // Seed dimension configs and academic resources
  await seedConfigIfEmpty();

  logger.info("Database seeded successfully");
}
