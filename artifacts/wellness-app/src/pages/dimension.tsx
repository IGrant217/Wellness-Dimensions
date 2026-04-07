import { useState } from "react";
import { useRoute } from "wouter";
import { Loader2 } from "lucide-react";
import { useGetDimensionScores, useLogDimensionScore, useGetCurrentScores, getGetDimensionScoresQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface DimensionConfig {
  label: string;
  color: string;
  emoji: string;
  description: string;
  tips: string[];
  lowLabel: string;
  highLabel: string;
}

const DIMENSION_CONFIG: Record<string, DimensionConfig> = {
  physical: {
    label: "Physical Wellness",
    color: "#4CAF50",
    emoji: "💪",
    description: "Caring for your body through exercise, nutrition, sleep, and preventive care.",
    tips: [
      "Aim for 30 minutes of movement daily — even a brisk walk counts.",
      "Drink at least 8 glasses of water throughout the day.",
      "Establish a consistent sleep schedule, even on weekends.",
      "Visit the campus rec center or join a group fitness class.",
    ],
    lowLabel: "Struggling",
    highLabel: "Thriving",
  },
  emotional: {
    label: "Emotional Wellness",
    color: "#FFC107",
    emoji: "🧠",
    description: "Understanding and respecting your feelings, values, and attitudes.",
    tips: [
      "Practice 5 minutes of mindfulness or deep breathing each day.",
      "Journal your thoughts and feelings regularly to process emotions.",
      "Reach out to campus counseling services if you're feeling overwhelmed.",
      "Connect with friends and loved ones to maintain emotional support.",
    ],
    lowLabel: "Overwhelmed",
    highLabel: "Balanced",
  },
  social: {
    label: "Social Wellness",
    color: "#E91E63",
    emoji: "🤝",
    description: "Maintaining healthy relationships and enjoying being with others.",
    tips: [
      "Join a club or organization that aligns with your interests.",
      "Schedule regular check-ins with friends, even just a quick text.",
      "Practice active listening in your conversations.",
      "Attend campus events and introduce yourself to new people.",
    ],
    lowLabel: "Isolated",
    highLabel: "Connected",
  },
  spiritual: {
    label: "Spiritual Wellness",
    color: "#9C27B0",
    emoji: "🌟",
    description: "Finding purpose, value, and meaning in your life.",
    tips: [
      "Spend time reflecting on what gives your life meaning and purpose.",
      "Practice gratitude by listing 3 things you're thankful for each day.",
      "Explore campus interfaith or meditation resources.",
      "Volunteer or engage in service activities that align with your values.",
    ],
    lowLabel: "Adrift",
    highLabel: "Purposeful",
  },
  environmental: {
    label: "Environmental Wellness",
    color: "#009688",
    emoji: "🌱",
    description: "Understanding how your environments affect you and improving them.",
    tips: [
      "Spend time outdoors — even 10 minutes in nature boosts mood.",
      "Keep your living and study space organized and clutter-free.",
      "Practice sustainability: recycle, reduce waste, and conserve energy.",
      "Personalize your workspace to make it comfortable and inspiring.",
    ],
    lowLabel: "Chaotic",
    highLabel: "Thriving",
  },
  financial: {
    label: "Financial Wellness",
    color: "#FF5722",
    emoji: "💰",
    description: "Managing your resources to live within your means.",
    tips: [
      "Track your spending for one week to understand your habits.",
      "Visit campus financial aid resources if you have budget concerns.",
      "Look for student discounts and free campus events for entertainment.",
      "Set a weekly budget and check in with it every Sunday.",
    ],
    lowLabel: "Stressed",
    highLabel: "Secure",
  },
  occupational: {
    label: "Occupational Wellness",
    color: "#3F51B5",
    emoji: "🎯",
    description: "Participating in activities that provide meaning and purpose in your career.",
    tips: [
      "Visit the career center to update your resume and LinkedIn profile.",
      "Seek internship or shadowing opportunities in your field of interest.",
      "Reflect on what type of work energizes you vs. drains you.",
      "Set one career goal this week, no matter how small.",
    ],
    lowLabel: "Unfulfilled",
    highLabel: "Fulfilled",
  },
};

interface DimensionPageProps {
  dimension: string;
}

function DimensionPageContent({ dimension }: DimensionPageProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [score, setScore] = useState([5]);

  const config = DIMENSION_CONFIG[dimension];
  if (!config) return <div className="text-center py-16 text-muted-foreground">Unknown dimension.</div>;

  const { data: scores, isLoading: scoresLoading } = useGetDimensionScores(
    { dimension, days: 30 },
    { query: { queryKey: getGetDimensionScoresQueryKey({ dimension, days: 30 }) } }
  );

  const { data: currentScores } = useGetCurrentScores();
  const currentScore = currentScores?.find(s => s.dimension === dimension)?.score ?? null;

  const logMutation = useLogDimensionScore();

  const handleLog = () => {
    logMutation.mutate({ data: { dimension, score: score[0] } }, {
      onSuccess: () => {
        toast({ title: "Score logged!" });
        queryClient.invalidateQueries({ queryKey: getGetDimensionScoresQueryKey() });
      }
    });
  };

  const chartData = scores?.map(s => ({
    date: format(parseISO(s.date), "MMM d"),
    score: s.score
  })).reverse() ?? [];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-4xl">{config.emoji}</span>
          <h1 className="text-3xl font-bold" style={{ color: config.color }}>{config.label}</h1>
        </div>
        <p className="text-muted-foreground">{config.description}</p>
        {currentScore !== null && (
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full text-white font-bold text-sm" style={{ backgroundColor: config.color }}>
            Current Score: {currentScore}/10
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Log Score */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Daily Check-In</CardTitle>
            <CardDescription>How are you feeling about your {config.label.toLowerCase()} today?</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-4">
              <Slider
                value={score}
                onValueChange={setScore}
                max={10}
                min={1}
                step={1}
                className="mb-6"
              />
              <div className="flex justify-between items-center text-sm font-medium mb-6">
                <span className="text-muted-foreground">{config.lowLabel} (1)</span>
                <span className="text-2xl font-black" style={{ color: config.color }}>{score[0]}/10</span>
                <span className="text-muted-foreground">{config.highLabel} (10)</span>
              </div>
              <Button
                className="w-full text-white"
                style={{ backgroundColor: config.color }}
                onClick={handleLog}
                disabled={logMutation.isPending}
              >
                {logMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Today's Score
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tips */}
        <Card style={{ backgroundColor: `${config.color}10`, borderColor: `${config.color}30` }}>
          <CardHeader>
            <CardTitle style={{ color: config.color }}>Wellness Tips</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm" style={{ color: config.color }}>
            {config.tips.map((tip, i) => (
              <p key={i}>• {tip}</p>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 30-Day Chart */}
      <Card>
        <CardHeader>
          <CardTitle>30-Day Progress</CardTitle>
        </CardHeader>
        <CardContent>
          {scoresLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
          ) : chartData.length === 0 ? (
            <div className="text-center p-12 text-muted-foreground">Log your first score to see your chart!</div>
          ) : (
            <div className="h-[280px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickMargin={10} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={config.color}
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function DimensionPage() {
  const [matchPhysical] = useRoute("/physical");
  const [matchEmotional] = useRoute("/emotional");
  const [matchSocial] = useRoute("/social");
  const [matchSpiritual] = useRoute("/spiritual");
  const [matchEnvironmental] = useRoute("/environmental");
  const [matchFinancial] = useRoute("/financial");
  const [matchOccupational] = useRoute("/occupational");

  const dimension = matchPhysical ? "physical"
    : matchEmotional ? "emotional"
    : matchSocial ? "social"
    : matchSpiritual ? "spiritual"
    : matchEnvironmental ? "environmental"
    : matchFinancial ? "financial"
    : matchOccupational ? "occupational"
    : null;

  if (!dimension) return <div className="text-center py-16 text-muted-foreground">Page not found.</div>;
  return <DimensionPageContent dimension={dimension} />;
}
