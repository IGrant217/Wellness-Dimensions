import { useState } from "react";
import { Loader2, Plus, BellRing } from "lucide-react";
import { useGetFeedPosts, useGetFeedStories, useGetInsights, useGetDimensionsConfig } from "@workspace/api-client-react";
import { PostCard } from "@/components/post-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import PhysicsWheel from "@/components/PhysicsWheel";
import { DIMENSIONS } from "@/components/WellnessWheel";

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
      {/* Physics Wheel Hero */}
      <div className="bg-white rounded-2xl mb-4 overflow-hidden" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.07)" }}>
        {/* Mobile / tablet: stacked */}
        <div className="flex flex-col items-center px-4 pt-6 pb-5 lg:hidden">
          <PhysicsWheel variant="feed" autoWobble />
          <p className="mt-4 font-bold text-[#1a1a1a] text-center text-[14px] md:text-[16px]">
            8 Dimensions of Wellness
          </p>
          <p className="mt-1 text-[12px] md:text-[13px] text-[#888] text-center mb-4">
            Maryville University
          </p>
          <div className="flex gap-2 overflow-x-auto w-full pb-1" style={{ scrollbarWidth: "none" }}>
            {DIMENSIONS.map(dim => (
              <button
                key={dim.name}
                onClick={() => console.log("Navigate to", dim.name)}
                style={{ background: dim.color, color: "#fff", border: "none", borderRadius: 999, padding: "6px 14px", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}
              >
                {dim.name}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop: side-by-side */}
        <div className="hidden lg:flex flex-row items-center gap-10 px-8 py-8">
          <PhysicsWheel variant="feed" autoWobble />
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: 22, fontWeight: 700, color: "#1a1a1a", marginBottom: 6 }}>
              8 Dimensions of Wellness
            </p>
            <p style={{ fontSize: 14, color: "#888", lineHeight: 1.6, marginBottom: 20 }}>
              Explore your wellness journey at Maryville University
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {DIMENSIONS.map(dim => (
                <button
                  key={dim.name}
                  onClick={() => console.log("Navigate to", dim.name)}
                  style={{ background: dim.color, color: "#fff", border: "none", borderRadius: 999, padding: "6px 14px", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", cursor: "pointer" }}
                >
                  {dim.name}
                </button>
              ))}
            </div>
            <p style={{ fontSize: 11, color: "#bbb" }}>Drag the wheel to explore</p>
          </div>
        </div>
      </div>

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
