import { useState } from "react";
import { format } from "date-fns";
import { Loader2, Plus, Search, Trash2, Pencil } from "lucide-react";
import {
  useGetJournalEntries,
  useCreateJournalEntry,
  useDeleteJournalEntry,
  useUpdateJournalEntry,
  getGetJournalEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const DIMENSIONS = [
  "physical", "emotional", "social", "intellectual",
  "spiritual", "environmental", "financial", "occupational",
];

const journalSchema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Body is required"),
  dimension: z.string().nullable().optional(),
});

type JournalForm = z.infer<typeof journalSchema>;

interface JournalEntry {
  id: number;
  title: string;
  body: string;
  dimension: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function Journal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dimensionFilter, setDimensionFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<JournalEntry | null>(null);

  const params = {
    search: search || undefined,
    dimension: dimensionFilter !== "all" ? dimensionFilter : undefined,
  };

  const { data: entries, isLoading } = useGetJournalEntries(params, {
    query: {
      queryKey: getGetJournalEntriesQueryKey(params),
    },
  });

  const createMutation = useCreateJournalEntry();
  const updateMutation = useUpdateJournalEntry();
  const deleteMutation = useDeleteJournalEntry();

  const createForm = useForm<JournalForm>({
    resolver: zodResolver(journalSchema),
    defaultValues: { title: "", body: "", dimension: null },
  });

  const editForm = useForm<JournalForm>({
    resolver: zodResolver(journalSchema),
    defaultValues: { title: "", body: "", dimension: null },
  });

  const onCreateSubmit = (data: JournalForm) => {
    createMutation.mutate(
      { data: { title: data.title, body: data.body, dimension: data.dimension ?? undefined } },
      {
        onSuccess: () => {
          toast({ title: "Journal entry created!" });
          setIsCreateOpen(false);
          createForm.reset();
          queryClient.invalidateQueries({ queryKey: getGetJournalEntriesQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to create entry", variant: "destructive" });
        },
      },
    );
  };

  const onEditSubmit = (data: JournalForm) => {
    if (!editEntry) return;
    updateMutation.mutate(
      { id: editEntry.id, data: { title: data.title, body: data.body, dimension: data.dimension ?? undefined } },
      {
        onSuccess: () => {
          toast({ title: "Entry updated!" });
          setEditEntry(null);
          queryClient.invalidateQueries({ queryKey: getGetJournalEntriesQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update entry", variant: "destructive" });
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Entry deleted" });
          queryClient.invalidateQueries({ queryKey: getGetJournalEntriesQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to delete entry", variant: "destructive" });
        },
      },
    );
  };

  const openEditDialog = (entry: JournalEntry) => {
    setEditEntry(entry);
    editForm.reset({
      title: entry.title,
      body: entry.body,
      dimension: entry.dimension ?? null,
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">Journal</h1>
          <p className="text-muted-foreground">Reflect on your daily wellness journey.</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-entry"><Plus className="w-4 h-4 mr-2" /> New Entry</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Write a Journal Entry</DialogTitle>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                <FormField
                  control={createForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input placeholder="Today's thoughts..." {...field} data-testid="input-journal-title" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="dimension"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dimension (Optional)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a dimension" />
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
                  control={createForm.control}
                  name="body"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Body</FormLabel>
                      <FormControl>
                        <Textarea className="min-h-[150px]" placeholder="How are you feeling?" {...field} data-testid="input-journal-body" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending} data-testid="btn-journal-save">
                    {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Entry
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search entries..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-journal-search"
          />
        </div>
        <Select value={dimensionFilter} onValueChange={setDimensionFilter}>
          <SelectTrigger className="w-full md:w-[200px]" data-testid="select-journal-dimension">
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

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin w-8 h-8 text-primary" />
        </div>
      ) : !entries || entries.length === 0 ? (
        <div className="text-center p-12 bg-muted/20 rounded-xl border border-dashed">
          <p className="text-muted-foreground">No journal entries found. Write your first one!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map(entry => (
            <Card key={entry.id} data-testid="journal-entry-card">
              <CardHeader className="pb-3 flex flex-row items-start justify-between">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-xl">{entry.title}</CardTitle>
                  <CardDescription className="mt-1 flex items-center gap-2 flex-wrap">
                    {format(new Date(entry.createdAt), "MMMM d, yyyy")}
                    {entry.dimension && entry.dimension !== "none" && (
                      <Badge variant="outline" className="capitalize bg-primary/5">{entry.dimension}</Badge>
                    )}
                  </CardDescription>
                </div>
                <div className="flex gap-1 ml-2 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(entry as JournalEntry)}
                    className="text-muted-foreground hover:text-primary transition-colors"
                    data-testid="btn-journal-edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(entry.id)}
                    className="text-destructive opacity-50 hover:opacity-100 transition-opacity"
                    data-testid="btn-journal-delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{entry.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={editEntry !== null} onOpenChange={open => { if (!open) setEditEntry(null); }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Journal Entry</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl><Input {...field} data-testid="input-journal-edit-title" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="dimension"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dimension (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a dimension" />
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
                control={editForm.control}
                name="body"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Body</FormLabel>
                    <FormControl>
                      <Textarea className="min-h-[150px]" {...field} data-testid="input-journal-edit-body" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateMutation.isPending} data-testid="btn-journal-update">
                  {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Update Entry
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
