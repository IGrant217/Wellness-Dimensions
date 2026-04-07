import { Loader2, Gift, Medal, Trophy } from "lucide-react";
import { useGetRewards, useGetLeaderboard } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Rewards() {
  const { data: rewards, isLoading: rewardsLoading } = useGetRewards();
  const { data: leaderboard, isLoading: leaderboardLoading } = useGetLeaderboard();

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Gift className="h-8 w-8 text-primary" />
          Rewards & Progress
        </h1>
        <p className="text-muted-foreground mt-1">Earn points by logging scores, journaling, and attending events.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-1 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="text-primary text-center">Your Balance</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            {rewardsLoading ? (
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            ) : (
              <>
                <div className="text-6xl font-black text-primary mb-2">{rewards?.points || 0}</div>
                <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Wellness Points</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-amber-500" />
              Level {rewards?.level || 1}: {rewards?.levelName || "Beginner"}
            </CardTitle>
            <CardDescription>
              {rewardsLoading ? "Loading progress..." : `${rewards?.pointsToNextLevel} points to next level`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rewardsLoading ? (
              <Progress value={0} className="h-4" />
            ) : (
              <Progress 
                value={100 - ((rewards?.pointsToNextLevel || 0) / 100 * 100)} 
                className="h-4 bg-secondary" 
                // Using styling to force a specific color if needed, but primary works
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-500" />
            Earned Badges
          </h2>
          {rewardsLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
          ) : rewards?.badges && rewards.badges.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {rewards.badges.map(badge => (
                <Card key={badge.id} className="text-center border-amber-100 bg-amber-50/30">
                  <CardContent className="pt-6">
                    <div className="text-4xl mb-3">{badge.emoji}</div>
                    <h3 className="font-bold text-sm mb-1">{badge.name}</h3>
                    <p className="text-[10px] text-muted-foreground">{badge.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No badges earned yet. Keep logging your wellness journey!
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Campus Leaderboard</h2>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboardLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="h-24 text-center">
                        <Loader2 className="animate-spin w-6 h-6 text-primary mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : leaderboard?.map((entry) => (
                    <TableRow key={entry.userId} className={entry.rank <= 3 ? "bg-amber-50/30" : ""}>
                      <TableCell className="text-center font-bold">
                        {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : entry.rank}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 border">
                            <AvatarImage src={entry.avatarUrl || ""} />
                            <AvatarFallback>{entry.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-sm">{entry.name}</div>
                            <div className="text-xs text-muted-foreground">{entry.school}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-bold text-primary">{entry.points}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
