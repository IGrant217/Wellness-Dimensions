import { useState } from "react";
import { format } from "date-fns";
import { Star, Leaf, Droplet, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Post, useReactToFeedPost, useReactToCommunityPost, getGetFeedPostsQueryKey, getGetCommunityPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const DIMENSION_COLORS: Record<string, string> = {
  physical: "bg-green-100 text-green-800",
  emotional: "bg-yellow-100 text-yellow-800",
  social: "bg-pink-100 text-pink-800",
  intellectual: "bg-blue-100 text-blue-800",
  spiritual: "bg-purple-100 text-purple-800",
  environmental: "bg-teal-100 text-teal-800",
  financial: "bg-orange-100 text-orange-800",
  occupational: "bg-indigo-100 text-indigo-800",
};

export function PostCard({ post }: { post: Post }) {
  const queryClient = useQueryClient();
  const reactToFeed = useReactToFeedPost();
  const reactToCommunity = useReactToCommunityPost();

  const handleReact = (emoji: string) => {
    const isFeed = post.source === "feed";
    const mutation = isFeed ? reactToFeed : reactToCommunity;
    
    mutation.mutate({ id: post.id, data: { emoji } }, {
      onSuccess: () => {
        if (isFeed) {
          queryClient.invalidateQueries({ queryKey: getGetFeedPostsQueryKey() });
        } else {
          queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() });
        }
      }
    });
  };

  const getReactionCount = (emoji: string) => {
    const reaction = post.reactions?.find(r => r.emoji === emoji);
    return reaction ? reaction.count : 0;
  };

  return (
    <Card className="mb-4">
      <CardHeader className="flex flex-row items-center gap-4 pb-2">
        <Avatar>
          <AvatarImage src={post.userAvatarUrl || ""} />
          <AvatarFallback>{post.userName.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">{post.userName}</h3>
            <span className="text-xs text-muted-foreground">{format(new Date(post.createdAt), "MMM d, h:mm a")}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{post.userSchool}</span>
            {post.dimension && (
              <Badge variant="outline" className={`text-[10px] ${DIMENSION_COLORS[post.dimension.toLowerCase()] || ""}`}>
                {post.dimension}
              </Badge>
            )}
            {post.postType && (
              <Badge variant="secondary" className="text-[10px] capitalize">
                {post.postType}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm">{post.content}</p>
      </CardContent>
      <CardFooter className="pt-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => handleReact("star")}>
            <Star className="w-4 h-4 mr-1 text-yellow-500" />
            <span className="text-xs">{getReactionCount("star")}</span>
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => handleReact("leaf")}>
            <Leaf className="w-4 h-4 mr-1 text-green-500" />
            <span className="text-xs">{getReactionCount("leaf")}</span>
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => handleReact("droplet")}>
            <Droplet className="w-4 h-4 mr-1 text-blue-500" />
            <span className="text-xs">{getReactionCount("droplet")}</span>
          </Button>
        </div>
        <div className="text-xs font-medium text-primary">
          {post.totalVibes} Vibes
        </div>
      </CardFooter>
    </Card>
  );
}
