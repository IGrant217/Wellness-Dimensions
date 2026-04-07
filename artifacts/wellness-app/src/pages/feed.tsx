import { useState } from "react";
import { Loader2, Plus, BellRing } from "lucide-react";
import { useGetFeedPosts, useGetFeedStories, useCreateFeedPost, getGetFeedPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function Feed() {
  const { data: posts, isLoading: postsLoading } = useGetFeedPosts();
  const { data: stories, isLoading: storiesLoading } = useGetFeedStories();
  const [showPing, setShowPing] = useState(true);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-6">Home Feed</h1>
        
        {/* Stories Row */}
        <div className="flex items-center gap-4 overflow-x-auto pb-4 scrollbar-hide">
          <div className="flex flex-col items-center gap-1 min-w-[72px] cursor-pointer">
            <div className="w-16 h-16 rounded-full border-2 border-primary border-dashed flex items-center justify-center bg-primary/10">
              <Plus className="w-6 h-6 text-primary" />
            </div>
            <span className="text-xs font-medium">Check-in</span>
          </div>
          {storiesLoading ? (
            <div className="flex items-center justify-center w-full h-16"><Loader2 className="animate-spin w-6 h-6 text-muted-foreground" /></div>
          ) : (
            stories?.map(story => (
              <div key={story.id} className="flex flex-col items-center gap-1 min-w-[72px] cursor-pointer group">
                <Avatar className="w-16 h-16 border-2 border-primary group-hover:scale-105 transition-transform">
                  <AvatarImage src={story.avatarUrl || ""} />
                  <AvatarFallback>{story.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium truncate w-full text-center">{story.name.split(' ')[0]}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {showPing && (
        <Alert className="mb-6 bg-yellow-50 border-yellow-200">
          <BellRing className="h-4 w-4 text-yellow-600" />
          <AlertTitle className="text-yellow-800">Smart Ping: Go Outside</AlertTitle>
          <AlertDescription className="text-yellow-700 flex items-center justify-between">
            <span>You've been studying for a while. Take a 10 minute walk to boost your Environmental and Physical wellness!</span>
            <Button variant="ghost" size="sm" onClick={() => setShowPing(false)} className="hover:bg-yellow-100 text-yellow-800">Dismiss</Button>
          </AlertDescription>
        </Alert>
      )}

      <div>
        {postsLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
        ) : posts?.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">No posts yet. Be the first to share!</div>
        ) : (
          posts?.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
