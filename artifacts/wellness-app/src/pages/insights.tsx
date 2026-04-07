import { Loader2, TrendingUp, AlertCircle, BarChart2 } from "lucide-react";
import { useGetInsights, useGetStreak } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip
} from "recharts";
import { format, parseISO } from "date-fns";

export default function Insights() {
  const { data: insights, isLoading: insightsLoading } = useGetInsights();
  const { data: streakData, isLoading: streakLoading } = useGetStreak();

  const radarData = insights?.dimensionScores.map(d => ({
    subject: d.dimension,
    score: d.score || 0,
    fullMark: 10
  })) || [];

  const lineData = insights?.overallScoreHistory.map(h => ({
    date: format(parseISO(h.date), "MMM d"),
    score: h.score
  })).reverse() || [];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BarChart2 className="h-8 w-8 text-primary" />
          Insights & Analytics
        </h1>
        <p className="text-muted-foreground mt-1">Deep dive into your wellness trends.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Current Streak</CardTitle>
          </CardHeader>
          <CardContent>
            {streakLoading ? (
              <Loader2 className="animate-spin h-6 w-6 text-primary" />
            ) : (
              <div className="flex items-end gap-2">
                <span className="text-5xl font-black text-primary">{streakData?.currentStreak || 0}</span>
                <span className="text-lg font-bold text-muted-foreground mb-1 block">days</span>
              </div>
            )}
            <p className="text-sm mt-2">Longest streak: {streakData?.longestStreak || 0} days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center gap-2 space-y-0">
            <TrendingUp className="h-5 w-5 text-green-500" />
            <CardTitle className="text-sm font-medium">Most Active</CardTitle>
          </CardHeader>
          <CardContent>
            {insightsLoading ? (
              <Loader2 className="animate-spin h-6 w-6 text-primary" />
            ) : (
              <div className="text-2xl font-bold capitalize text-green-600">
                {insights?.mostActiveDimension || "Keep logging!"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center gap-2 space-y-0">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            <CardTitle className="text-sm font-medium">Needs Attention</CardTitle>
          </CardHeader>
          <CardContent>
            {insightsLoading ? (
              <Loader2 className="animate-spin h-6 w-6 text-primary" />
            ) : (
              <div className="text-2xl font-bold capitalize text-amber-600">
                {insights?.needsAttentionDimension || "Looking balanced"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Dimension Balance</CardTitle>
            <CardDescription>Your current scores across all 8 dimensions.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full">
              {insightsLoading ? (
                <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                    <Radar
                      name="Score"
                      dataKey="score"
                      stroke="#C8102E"
                      fill="#C8102E"
                      fillOpacity={0.4}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overall Trend</CardTitle>
            <CardDescription>Your average wellness score over time.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full">
              {insightsLoading ? (
                <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
              ) : lineData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-muted-foreground text-sm">Not enough data to show trends.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickMargin={10} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Line type="monotone" dataKey="score" stroke="#C8102E" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
