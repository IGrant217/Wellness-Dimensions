import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Loader2, Calendar as CalendarIcon, MapPin, Users, Check } from "lucide-react";
import { useGetEvents, useRsvpEvent, getGetEventsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const DIMENSIONS = [
  "physical", "emotional", "social", "intellectual",
  "spiritual", "environmental", "financial", "occupational",
];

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

export default function Events() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [upcoming, setUpcoming] = useState<"true" | "false">("true");
  const [dimensionFilter, setDimensionFilter] = useState("all");

  const params = {
    upcoming: upcoming === "true",
    dimension: dimensionFilter !== "all" ? dimensionFilter : undefined,
  };

  const { data: events, isLoading } = useGetEvents(params, {
    query: {
      queryKey: getGetEventsQueryKey(params),
    },
  });

  const rsvpMutation = useRsvpEvent();

  const handleRsvp = (id: number) => {
    rsvpMutation.mutate(
      { id },
      {
        onSuccess: (res) => {
          toast({ title: res.rsvped ? "RSVP Confirmed!" : "RSVP Cancelled" });
          queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update RSVP", variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <CalendarIcon className="h-8 w-8 text-primary" />
            Campus Events
          </h1>
          <p className="text-muted-foreground mt-1">Discover activities to boost your wellness dimensions.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={dimensionFilter} onValueChange={setDimensionFilter}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-events-dimension">
              <SelectValue placeholder="All Dimensions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dimensions</SelectItem>
              {DIMENSIONS.map(d => (
                <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Tabs value={upcoming} onValueChange={(v) => setUpcoming(v as "true" | "false")}>
            <TabsList>
              <TabsTrigger value="true" data-testid="tab-upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="false" data-testid="tab-past">Past Events</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 flex justify-center p-12">
            <Loader2 className="animate-spin w-8 h-8 text-primary" />
          </div>
        ) : !events || events.length === 0 ? (
          <div className="col-span-2 text-center p-12 text-muted-foreground border rounded-xl bg-card">
            No events found.
          </div>
        ) : (
          events.map(event => (
            <Card key={event.id} className="flex flex-col h-full hover:shadow-md transition-shadow" data-testid="event-card">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge
                    variant="outline"
                    className={`capitalize ${event.dimension ? DIMENSION_COLORS[event.dimension.toLowerCase()] ?? "" : ""}`}
                  >
                    {event.dimension || "General"}
                  </Badge>
                  <span className="text-sm font-semibold text-primary">
                    {format(parseISO(event.eventDate), "MMM d, h:mm a")}
                  </span>
                </div>
                <CardTitle className="text-xl leading-tight">{event.title}</CardTitle>
                <CardDescription className="flex items-center gap-1 mt-2 text-sm">
                  <MapPin className="w-3.5 h-3.5" /> {event.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 text-sm text-muted-foreground">
                {event.description}
              </CardContent>
              <CardFooter className="pt-4 flex items-center justify-between border-t mt-auto">
                <div className="flex items-center text-sm font-medium text-muted-foreground">
                  <Users className="w-4 h-4 mr-1.5" />
                  {event.rsvpCount} going
                </div>
                <Button
                  variant={event.hasRsvped ? "secondary" : "default"}
                  onClick={() => handleRsvp(event.id)}
                  disabled={rsvpMutation.isPending}
                  data-testid="btn-rsvp"
                >
                  {event.hasRsvped ? (
                    <><Check className="w-4 h-4 mr-2" /> Going</>
                  ) : (
                    "RSVP"
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
