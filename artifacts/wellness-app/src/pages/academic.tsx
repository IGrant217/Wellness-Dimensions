import { useState } from "react";
import { Loader2, BookOpen } from "lucide-react";
import { useGetDimensionScores, useLogDimensionScore, getGetDimensionScoresQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Academic() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [score, setScore] = useState([5]);

  const { data: scores, isLoading } = useGetDimensionScores(
    { dimension: "intellectual", days: 30 },
    { query: { queryKey: getGetDimensionScoresQueryKey({ dimension: "intellectual", days: 30 }) } }
  );

  const logMutation = useLogDimensionScore();

  const handleLogScore = () => {
    logMutation.mutate({ data: { dimension: "intellectual", score: score[0] } }, {
      onSuccess: () => {
        toast({ title: "Score logged successfully!" });
        queryClient.invalidateQueries({ queryKey: getGetDimensionScoresQueryKey() });
      }
    });
  };

  const chartData = scores?.map(s => ({
    date: format(parseISO(s.date), "MMM d"),
    score: s.score
  })).reverse() || [];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-blue-600 flex items-center gap-2">
          <BookOpen className="h-8 w-8" />
          Academic & Intellectual Wellness
        </h1>
        <p className="text-muted-foreground mt-2">Grow your mind, maintain curiosity, and manage your studies effectively.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Daily Log</CardTitle>
            <CardDescription>How intellectually stimulated and academically on-track do you feel today?</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-6">
              <Slider 
                value={score} 
                onValueChange={setScore} 
                max={10} 
                min={1} 
                step={1} 
                className="mb-8"
              />
              <div className="flex justify-between items-center text-sm font-medium mb-6">
                <span className="text-muted-foreground">Struggling (1)</span>
                <span className="text-2xl font-bold text-blue-600">{score[0]}/10</span>
                <span className="text-muted-foreground">Thriving (10)</span>
              </div>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700" 
                onClick={handleLogScore}
                disabled={logMutation.isPending}
              >
                {logMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Today's Score
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 border-blue-100">
          <CardHeader>
            <CardTitle className="text-blue-800">Study Tips</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-blue-900">
            <p>• <strong>Pomodoro Technique:</strong> Study for 25 minutes, then take a 5-minute break.</p>
            <p>• <strong>Active Recall:</strong> Explain concepts out loud as if teaching someone else.</p>
            <p>• <strong>Space it out:</strong> Review material over several days rather than cramming.</p>
            <p>• <strong>Connect:</strong> Form study groups with peers in your challenging classes.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>30-Day Progress</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
          ) : chartData.length === 0 ? (
            <div className="text-center p-12 text-muted-foreground">Log your first score to see your chart!</div>
          ) : (
            <div className="h-[300px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickMargin={10} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#2196F3" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
