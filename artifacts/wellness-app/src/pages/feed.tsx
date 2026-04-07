import { useState } from "react";
import { Loader2, Plus, BellRing } from "lucide-react";
import { useGetFeedPosts, useGetFeedStories, useGetInsights, useGetDimensionsConfig } from "@workspace/api-client-react";
import { PostCard } from "@/components/post-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import WheelHero from "@/components/WheelHero";

const DIMENSION_PATHS: Record<string, string> = {
  intellectual: "/academic",
  physical: "/physical",
  emotional: "/emotional",
  social: "/social",
  spiritual: "/spiritual",
  environmental: "/environmental",
  financial: "/financial",
  occupational: "/occupational",
};

export default function Feed() {
  const { data: posts, isLoading: postsLoading } = useGetFeedPosts();
  const { data: stories, isLoading: storiesLoading } = useGetFeedStories();
  const { data: insights } = useGetInsights();
  const { data: dimensionConfigs } = useGetDimensionsConfig();
  const [pingDismissed, setPingDismissed] = useState(false);

  const needsAttention = insights?.needsAttentionDimension;
  const attentionConfig = dimensionConfigs?.find(c => c.dimension === needsAttention);
  const pingTip = attentionConfig?.feedTip ?? null;
  const pingPath = needsAttention ? DIMENSION_PATHS[needsAttention] : null;
  const showPing = !pingDismissed && !!pingTip;

  return (
    <div className="max-w-2xl mx-auto">
      <WheelHero />

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-6">Home Feed</h1>

        <div className="flex items-center gap-4 overflow-x-auto pb-4 scrollbar-hide">
          <div className="flex flex-col items-center gap-1 min-w-[72px] cursor-pointer">
            <div className="w-16 h-16 rounded-full border-2 border-primary border-dashed flex items-center justify-center bg-primary/10">
              <Plus className="w-6 h-6 text-primary" />
            </div>
            <span className="text-xs font-medium">Check-in</span>
          </div>
          {storiesLoading ? (
            <div className="flex items-center justify-center w-full h-16">
              <Loader2 className="animate-spin w-6 h-6 text-muted-foreground" />
            </div>
          ) : (
            stories?.map(story => (
              <div key={story.id} className="flex flex-col items-center gap-1 min-w-[72px] cursor-pointer group">
                <Avatar className="w-16 h-16 border-2 border-primary group-hover:scale-105 transition-transform">
                  <AvatarImage src={story.avatarUrl ?? ""} />
                  <AvatarFallback>{story.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium truncate w-full text-center">{story.name.split(" ")[0]}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {showPing && pingTip && attentionConfig && (
        <Alert className="mb-6 bg-yellow-50 border-yellow-200">
          <BellRing className="h-4 w-4 text-yellow-600" />
          <AlertTitle className="text-yellow-800">
            Wellness Tip: {attentionConfig.label} Needs Attention
          </AlertTitle>
          <AlertDescription className="text-yellow-700">
            <span>{pingTip}</span>
            <div className="flex items-center gap-2 mt-2">
              {pingPath && (
                <Link href={pingPath}>
                  <Button variant="outline" size="sm" className="border-yellow-300 text-yellow-800 hover:bg-yellow-100 h-7 text-xs">
                    View Tips
                  </Button>
                </Link>
              )}
              <Button variant="ghost" size="sm" onClick={() => setPingDismissed(true)} className="hover:bg-yellow-100 text-yellow-800 h-7 text-xs">
                Dismiss
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div>
        {postsLoading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="animate-spin w-8 h-8 text-primary" />
          </div>
        ) : posts?.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">No posts yet. Be the first to share!</div>
        ) : (
          posts?.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
