import { Router, type IRouter } from "express";
import { requireAuth } from "../lib/auth";
import type { Response, Request } from "express";

const router: IRouter = Router();

const DIMENSION_CONFIGS = [
  {
    dimension: "physical",
    label: "Physical Wellness",
    color: "#4CAF50",
    emoji: "💪",
    description: "Caring for your body through exercise, nutrition, sleep, and preventive care.",
    lowLabel: "Struggling",
    highLabel: "Thriving",
    tips: [
      "Aim for 30 minutes of movement daily — even a brisk walk counts.",
      "Drink at least 8 glasses of water throughout the day.",
      "Establish a consistent sleep schedule, even on weekends.",
      "Visit the campus rec center or join a group fitness class.",
    ],
    feedTip: "Your physical score is low. Try a 10-minute walk or stretch break!",
  },
  {
    dimension: "emotional",
    label: "Emotional Wellness",
    color: "#FFC107",
    emoji: "🧠",
    description: "Understanding and respecting your feelings, values, and attitudes.",
    lowLabel: "Overwhelmed",
    highLabel: "Balanced",
    tips: [
      "Practice 5 minutes of mindfulness or deep breathing each day.",
      "Journal your thoughts and feelings regularly to process emotions.",
      "Reach out to campus counseling services if you're feeling overwhelmed.",
      "Connect with friends and loved ones to maintain emotional support.",
    ],
    feedTip: "Your emotional wellness needs attention. Consider journaling your feelings today.",
  },
  {
    dimension: "social",
    label: "Social Wellness",
    color: "#E91E63",
    emoji: "🤝",
    description: "Maintaining healthy relationships and enjoying being with others.",
    lowLabel: "Isolated",
    highLabel: "Connected",
    tips: [
      "Join a club or organization that aligns with your interests.",
      "Schedule regular check-ins with friends, even just a quick text.",
      "Practice active listening in your conversations.",
      "Attend campus events and introduce yourself to new people.",
    ],
    feedTip: "You haven't been very social lately. Reach out to a friend or attend a campus event!",
  },
  {
    dimension: "intellectual",
    label: "Intellectual Wellness",
    color: "#2196F3",
    emoji: "📚",
    description: "Engaging in stimulating activities that expand knowledge and skills.",
    lowLabel: "Struggling",
    highLabel: "Thriving",
    tips: [
      "Read something outside your field of study each week.",
      "Attend a campus lecture, workshop, or event.",
      "Challenge yourself with a new puzzle, game, or creative project.",
      "Form a study group to discuss and debate ideas with peers.",
    ],
    feedTip: "Your intellectual score is low. Try reading something new or visiting the Academic page.",
  },
  {
    dimension: "spiritual",
    label: "Spiritual Wellness",
    color: "#9C27B0",
    emoji: "🌟",
    description: "Finding purpose, value, and meaning in your life.",
    lowLabel: "Adrift",
    highLabel: "Purposeful",
    tips: [
      "Spend time reflecting on what gives your life meaning and purpose.",
      "Practice gratitude by listing 3 things you're thankful for each day.",
      "Explore campus interfaith or meditation resources.",
      "Volunteer or engage in service activities that align with your values.",
    ],
    feedTip: "Take a moment to reflect on what gives your life meaning and purpose.",
  },
  {
    dimension: "environmental",
    label: "Environmental Wellness",
    color: "#009688",
    emoji: "🌱",
    description: "Understanding how your environments affect you and improving them.",
    lowLabel: "Chaotic",
    highLabel: "Thriving",
    tips: [
      "Spend time outdoors — even 10 minutes in nature boosts mood.",
      "Keep your living and study space organized and clutter-free.",
      "Practice sustainability: recycle, reduce waste, and conserve energy.",
      "Personalize your workspace to make it comfortable and inspiring.",
    ],
    feedTip: "Your environment score is low. Tidy up your space or spend time in nature!",
  },
  {
    dimension: "financial",
    label: "Financial Wellness",
    color: "#FF5722",
    emoji: "💰",
    description: "Managing your resources to live within your means.",
    lowLabel: "Stressed",
    highLabel: "Secure",
    tips: [
      "Track your spending for one week to understand your habits.",
      "Visit campus financial aid resources if you have budget concerns.",
      "Look for student discounts and free campus events for entertainment.",
      "Set a weekly budget and check in with it every Sunday.",
    ],
    feedTip: "Financial stress is up. Review your budget or visit the campus financial aid office.",
  },
  {
    dimension: "occupational",
    label: "Occupational Wellness",
    color: "#3F51B5",
    emoji: "🎯",
    description: "Participating in activities that provide meaning and purpose in your career.",
    lowLabel: "Unfulfilled",
    highLabel: "Fulfilled",
    tips: [
      "Visit the career center to update your resume and LinkedIn profile.",
      "Seek internship or shadowing opportunities in your field of interest.",
      "Reflect on what type of work energizes you vs. drains you.",
      "Set one career goal this week, no matter how small.",
    ],
    feedTip: "Your occupational wellness is low. Explore career resources or set a small work goal.",
  },
];

router.get("/dimensions/config", requireAuth, (_req: Request, res: Response) => {
  res.json(DIMENSION_CONFIGS);
});

export default router;
