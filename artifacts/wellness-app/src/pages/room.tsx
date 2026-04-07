import { Loader2, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useGetCurrentScores } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { WellnessWheel } from "@/components/wellness-wheel";

const DIMENSION_COLORS: Record<string, string> = {
  physical: "#4CAF50",
  emotional: "#FFC107",
  social: "#E91E63",
  intellectual: "#2196F3",
  spiritual: "#9C27B0",
  environmental: "#009688",
  financial: "#FF5722",
  occupational: "#3F51B5",
};

export default function Room() {
  const [, navigate] = useLocation();
  const { data: scores, isLoading } = useGetCurrentScores();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-2 mb-2">
          <Sparkles className="h-8 w-8 text-primary" />
          Your Wellness Room
        </h1>
        <p className="text-muted-foreground">Your personal space to visualize and balance your 8 dimensions.</p>
      </div>

      <div className="flex flex-col items-center justify-center mb-12">
        {isLoading ? (
          <div className="h-[400px] flex items-center justify-center">
            <Loader2 className="animate-spin w-12 h-12 text-primary" />
          </div>
        ) : scores && scores.length === 8 ? (
          <div className="w-full max-w-[400px] aspect-square relative">
            <WellnessWheel
              scores={scores}
              size={400}
              interactive={true}
              onWedgeClick={(dim) => {
                const path = dim === "intellectual" ? "/academic" : "/insights";
                navigate(path);
              }}
            />
          </div>
        ) : null}
      </div>

      <h2 className="text-2xl font-bold mb-6">Current Scores</h2>

      {isLoading ? (
        <div className="flex justify-center">
          <Loader2 className="animate-spin w-8 h-8 text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scores?.map(score => {
            const dimName = score.dimension.toLowerCase();
            const color = DIMENSION_COLORS[dimName] ?? score.color;
            const val = score.score ?? 0;
            const percent = val * 10;

            return (
              <Card key={score.dimension} className="overflow-hidden hover:shadow-md transition-shadow" data-testid="dimension-score-card">
                <CardContent className="p-0">
                  <div className="flex items-center p-4">
                    <div
                      className="w-3 h-12 rounded-full mr-4 shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold capitalize">{score.dimension}</h3>
                        <span className="font-bold text-sm">{val}/10</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${percent}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
