import { useState, useMemo } from "react";
import { format, parseISO, isToday, isThisWeek, isWeekend, isValid } from "date-fns";
import { RefreshCw, Calendar as CalendarIcon, MapPin, Users, Check, ExternalLink, Search } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRsvpEvent } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getToken } from "@/lib/auth";

const DIMENSION_COLORS: Record<string, { bg: string; text: string; banner: string }> = {
  physical:      { bg: "bg-green-100",   text: "text-green-800",   banner: "bg-green-500" },
  emotional:     { bg: "bg-yellow-100",  text: "text-yellow-800",  banner: "bg-yellow-500" },
  social:        { bg: "bg-pink-100",    text: "text-pink-800",    banner: "bg-pink-500" },
  intellectual:  { bg: "bg-blue-100",    text: "text-blue-800",    banner: "bg-blue-500" },
  spiritual:     { bg: "bg-purple-100",  text: "text-purple-800",  banner: "bg-purple-500" },
  environmental: { bg: "bg-teal-100",    text: "text-teal-800",    banner: "bg-teal-500" },
  financial:     { bg: "bg-orange-100",  text: "text-orange-800",  banner: "bg-orange-500" },
  occupational:  { bg: "bg-indigo-100",  text: "text-indigo-800",  banner: "bg-indigo-500" },
  academic:      { bg: "bg-blue-100",    text: "text-blue-800",    banner: "bg-blue-400" },
  belonging:     { bg: "bg-rose-100",    text: "text-rose-800",    banner: "bg-rose-500" },
  purpose:       { bg: "bg-violet-100",  text: "text-violet-800",  banner: "bg-violet-500" },
  general:       { bg: "bg-gray-100",    text: "text-gray-700",    banner: "bg-gray-400" },
};

function getDimColor(dimension: string) {
  return DIMENSION_COLORS[dimension?.toLowerCase()] ?? DIMENSION_COLORS.general;
}

const ALL_EVENTS_KEY = ["events", "all"];

interface MergedEvent {
  id: string;
  title: string;
  description: string;
  location: string;
  dimension: string;
  eventDate: string;
  endsOn: string | null;
  rsvpCount: number;
  hasRsvped: boolean;
  organizationName: string;
  imagePath: string | null;
  categoryNames: string[];
  source: "local" | "getinvolvedmu";
  externalUrl: string | null;
  localId: number | null;
}

interface AllEventsResponse {
  success: boolean;
  events: MergedEvent[];
  total: number;
  breakdown: { local: number; external: number };
  source: "live" | "local_only";
}

async function fetchAllEvents(): Promise<AllEventsResponse> {
  const token = getToken();
  const res = await fetch("/api/events/all", {
    headers: {
      "Authorization": token ? `Bearer ${token}` : "",
      "Accept": "application/json",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function parseDate(dateStr: string): Date {
  try {
    const d = parseISO(dateStr);
    return isValid(d) ? d : new Date(dateStr);
  } catch {
    return new Date(dateStr);
  }
}

type TimeFilter = "all" | "today" | "week" | "weekend";

const TIME_FILTERS: { label: string; value: TimeFilter }[] = [
  { label: "All", value: "all" },
  { label: "Today", value: "today" },
  { label: "This Week", value: "week" },
  { label: "This Weekend", value: "weekend" },
];

export default function Events() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dimensionFilter, setDimensionFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  const { data, isLoading, isFetching } = useQuery<AllEventsResponse>({
    queryKey: ALL_EVENTS_KEY,
    queryFn: fetchAllEvents,
    staleTime: 2 * 60 * 1000,
  });

  const rsvpMutation = useRsvpEvent();

  const handleRsvp = (event: MergedEvent) => {
    if (event.source === "getinvolvedmu" && event.externalUrl) {
      window.open(event.externalUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (!event.localId) return;
    rsvpMutation.mutate(
      { id: event.localId },
      {
        onSuccess: (res) => {
          toast({ title: res.rsvped ? "RSVP Confirmed! +10 pts" : "RSVP Cancelled" });
          queryClient.invalidateQueries({ queryKey: ALL_EVENTS_KEY });
        },
        onError: () => {
          toast({ title: "Failed to update RSVP", variant: "destructive" });
        },
      }
    );
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ALL_EVENTS_KEY });
  };

  const availableDimensions = useMemo(() => {
    if (!data?.events) return [];
    const dims = new Set(data.events.map(e => e.dimension?.toLowerCase()).filter(Boolean));
    return Array.from(dims).sort();
  }, [data?.events]);

  const filtered = useMemo(() => {
    if (!data?.events) return [];
    return data.events.filter(event => {
      const q = search.toLowerCase();
      if (q) {
        const haystack = [event.title, event.description, event.location, event.organizationName]
          .join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (dimensionFilter !== "all" && event.dimension?.toLowerCase() !== dimensionFilter) return false;
      if (timeFilter !== "all") {
        const d = parseDate(event.eventDate);
        if (timeFilter === "today" && !isToday(d)) return false;
        if (timeFilter === "week" && !isThisWeek(d, { weekStartsOn: 1 })) return false;
        if (timeFilter === "weekend" && !isWeekend(d)) return false;
      }
      return true;
    });
  }, [data?.events, search, dimensionFilter, timeFilter]);

  const sourceStatus = data?.source;
  const isLive = sourceStatus === "live";

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <CalendarIcon className="h-8 w-8 text-primary" />
              Campus Events
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {!isLoading && data && (
                <>
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${isLive ? "bg-green-500" : "bg-amber-400"}`}
                  />
                  <span className="text-sm text-muted-foreground">
                    {isLive ? "Live from GetInvolvedMU" : "Local events only"}
                  </span>
                  <span className="text-sm text-muted-foreground">·</span>
                  <span className="text-sm text-muted-foreground font-medium">
                    {filtered.length} event{filtered.length !== 1 ? "s" : ""} at Maryville
                  </span>
                </>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isFetching}
            className="shrink-0"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search events, organizations, locations…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Time filter pills */}
      <div className="flex gap-2 flex-wrap mb-3">
        {TIME_FILTERS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => setTimeFilter(value)}
            className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
              timeFilter === value
                ? "bg-primary text-white border-primary"
                : "border-border text-muted-foreground hover:border-primary hover:text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Dimension filter pills */}
      {availableDimensions.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-6">
          <button
            onClick={() => setDimensionFilter("all")}
            className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
              dimensionFilter === "all"
                ? "bg-gray-700 text-white border-gray-700"
                : "border-border text-muted-foreground hover:border-gray-700 hover:text-gray-700"
            }`}
          >
            All Dimensions
          </button>
          {availableDimensions.map(dim => {
            const color = getDimColor(dim);
            const active = dimensionFilter === dim;
            return (
              <button
                key={dim}
                onClick={() => setDimensionFilter(active ? "all" : dim)}
                className={`px-3 py-1 rounded-full text-sm font-medium border capitalize transition-colors ${
                  active
                    ? `${color.bg} ${color.text} border-current`
                    : "border-border text-muted-foreground hover:border-current"
                }`}
                style={active ? {} : {}}
              >
                {dim}
              </button>
            );
          })}
        </div>
      )}

      {/* Cards grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-24 w-full rounded-none" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </Card>
          ))
        ) : filtered.length === 0 ? (
          <div className="col-span-2 text-center p-12 text-muted-foreground border rounded-xl bg-card">
            No events found. Try adjusting your filters.
          </div>
        ) : (
          filtered.map(event => {
            const dimColor = getDimColor(event.dimension);
            const isExternal = event.source === "getinvolvedmu";
            let eventDate: Date | null = null;
            try { eventDate = parseDate(event.eventDate); } catch { /* noop */ }

            return (
              <Card key={event.id} className="flex flex-col h-full hover:shadow-md transition-shadow overflow-hidden" data-testid="event-card">
                {/* Banner */}
                {event.imagePath ? (
                  <img
                    src={`https://getinvolvedmu.maryville.edu${event.imagePath}`}
                    alt={event.title}
                    className="h-28 w-full object-cover"
                    onError={e => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className={`h-20 w-full ${dimColor.banner} flex items-center justify-center opacity-80`}>
                    <CalendarIcon className="h-8 w-8 text-white/70" />
                  </div>
                )}

                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                    {/* Source badge */}
                    {isExternal ? (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-600 text-white">
                        GetInvolvedMU
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-white">
                        MU Wellness
                      </span>
                    )}
                    {/* Dimension badge */}
                    <Badge
                      variant="outline"
                      className={`capitalize text-[11px] ${dimColor.bg} ${dimColor.text} border-transparent`}
                    >
                      {event.dimension || "General"}
                    </Badge>
                  </div>
                  <div className="font-bold text-base leading-tight">{event.title}</div>
                  {event.organizationName && (
                    <div className="text-xs text-muted-foreground mt-0.5">{event.organizationName}</div>
                  )}
                </CardHeader>

                <CardContent className="flex-1 px-4 pb-2 space-y-1.5">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{event.location || "Maryville University"}</span>
                  </div>
                  {eventDate && isValid(eventDate) && (
                    <div className="text-sm font-medium text-primary">
                      {format(eventDate, "EEE, MMM d · h:mm a")}
                    </div>
                  )}
                  {event.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{event.description}</p>
                  )}
                </CardContent>

                <CardFooter className="pt-3 px-4 pb-4 flex items-center justify-between border-t mt-auto gap-2">
                  {isExternal ? (
                    <span className="text-xs text-muted-foreground">Open on GetInvolvedMU</span>
                  ) : (
                    <div className="flex items-center text-sm font-medium text-muted-foreground">
                      <Users className="w-4 h-4 mr-1.5" />
                      {event.rsvpCount} going
                    </div>
                  )}
                  <Button
                    variant={event.hasRsvped ? "secondary" : "default"}
                    size="sm"
                    onClick={() => handleRsvp(event)}
                    disabled={!isExternal && rsvpMutation.isPending}
                    data-testid="btn-rsvp"
                  >
                    {isExternal ? (
                      <><ExternalLink className="w-3.5 h-3.5 mr-1.5" /> View Event</>
                    ) : event.hasRsvped ? (
                      <><Check className="w-3.5 h-3.5 mr-1.5" /> Going</>
                    ) : (
                      "RSVP"
                    )}
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
