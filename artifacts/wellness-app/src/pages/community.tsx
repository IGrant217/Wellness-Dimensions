import { useState } from "react";
import { Loader2, Plus, Users } from "lucide-react";
import { useGetCommunityPosts, useCreateCommunityPost, getGetCommunityPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const DIMENSIONS = [
  "physical", "emotional", "social", "intellectual",
  "spiritual", "environmental", "financial", "occupational",
];

const postSchema = z.object({
  content: z.string().min(1, "Post content is required"),
  dimension: z.string().nullable().optional(),
  postType: z.string().min(1, "Post type is required"),
});

type PostForm = z.infer<typeof postSchema>;

export default function Community() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<"latest" | "vibes">("latest");
  const [dimensionFilter, setDimensionFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const params = {
    sort,
    dimension: dimensionFilter !== "all" ? dimensionFilter : undefined,
  };

  const { data: posts, isLoading } = useGetCommunityPosts(params, {
    query: {
      queryKey: getGetCommunityPostsQueryKey(params),
    },
  });

  const createMutation = useCreateCommunityPost();

  const form = useForm<PostForm>({
    resolver: zodResolver(postSchema),
    defaultValues: { content: "", dimension: null, postType: "discussion" },
  });

  const onSubmit = (data: PostForm) => {
    createMutation.mutate(
      {
        data: {
          content: data.content,
          postType: data.postType,
          dimension: data.dimension && data.dimension !== "none" ? data.dimension : undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Posted to community!" });
          setIsDialogOpen(false);
          form.reset();
          queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to post", variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="h-8 w-8 text-primary" />
            Community
          </h1>
          <p className="text-muted-foreground mt-1">Connect, share, and support each other.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-community-post"><Plus className="w-4 h-4 mr-2" /> Share something</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create a Community Post</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>What's on your mind?</FormLabel>
                      <FormControl>
                        <Textarea
                          className="min-h-[100px]"
                          placeholder="Share a tip, ask a question, or celebrate a win!"
                          {...field}
                          data-testid="input-community-content"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dimension"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dimension Tag</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {DIMENSIONS.map(d => (
                              <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="postType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Post Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="discussion">Discussion</SelectItem>
                            <SelectItem value="question">Question</SelectItem>
                            <SelectItem value="win">Win/Celebration</SelectItem>
                            <SelectItem value="tip">Tip/Advice</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending} data-testid="btn-community-submit">
                    {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Post
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <Tabs value={sort} onValueChange={(v) => setSort(v as "latest" | "vibes")} className="w-full sm:w-auto">
          <TabsList>
            <TabsTrigger value="latest" data-testid="tab-latest">Latest</TabsTrigger>
            <TabsTrigger value="vibes" data-testid="tab-vibes">Most Vibes</TabsTrigger>
          </TabsList>
        </Tabs>
        <Select value={dimensionFilter} onValueChange={setDimensionFilter}>
          <SelectTrigger className="w-full sm:w-[200px] ml-auto" data-testid="select-community-dimension">
            <SelectValue placeholder="Filter by Dimension" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Dimensions</SelectItem>
            {DIMENSIONS.map(d => (
              <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
        ) : !posts || posts.length === 0 ? (
          <div className="text-center p-12 text-muted-foreground border rounded-xl bg-card">
            No posts found in this category.
          </div>
        ) : (
          posts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
