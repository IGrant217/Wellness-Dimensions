import { useRoute } from "wouter";
import { Loader2 } from "lucide-react";
import {
  useGetDimensionScores, useLogDimensionScore, useGetCurrentScores,
  useGetDimensionsConfig, getGetDimensionScoresQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const DIMENSION_KEYS = ["physical", "emotional", "social", "spiritual", "environmental", "financial", "occupational"];

function DimensionPageContent({ dimension }: { dimension: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [score, setScore] = useState([5]);

  const { data: allConfigs, isLoading: configLoading } = useGetDimensionsConfig();
  const config = allConfigs?.find(c => c.dimension === dimension);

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

  if (configLoading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="animate-spin w-10 h-10 text-primary" />
      </div>
    );
  }

  if (!config) {
    return <div className="text-center py-16 text-muted-foreground">Unknown dimension.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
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
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Daily Check-In</CardTitle>
            <CardDescription>How are you feeling about your {config.label.toLowerCase()} today?</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-4">
              <Slider value={score} onValueChange={setScore} max={10} min={1} step={1} className="mb-6" />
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
                  <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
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

  if (!dimension || !DIMENSION_KEYS.includes(dimension)) {
    return <div className="text-center py-16 text-muted-foreground">Page not found.</div>;
  }

  return <DimensionPageContent dimension={dimension} />;
}
