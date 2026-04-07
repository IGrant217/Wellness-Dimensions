import { useState, useMemo, useRef, useEffect } from "react";
import { format, parseISO, isToday, isTomorrow, isThisWeek, isWeekend, isThisMonth, isValid } from "date-fns";
import { RefreshCw, MapPin, Search, X, Heart, MessageCircle, Sparkles, Send, ChevronUp } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRsvpEvent } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { getToken } from "@/lib/auth";

/* ─── Dimension colours (card bands + pills) ─────────────────────────── */
const DIM_COLOR: Record<string, string> = {
  environmental: "#8B0000",
  emotional:     "#C0392B",
  financial:     "#D4820A",
  social:        "#27825A",
  belonging:     "#1A7A6E",
  purpose:       "#2C3E80",
  physical:      "#6B3080",
  academic:      "#8E1A72",
  occupational:  "#2C3E80",
  intellectual:  "#1A4A8E",
  spiritual:     "#6B3080",
  general:       "#888888",
};
function dimColor(d: string) { return DIM_COLOR[d?.toLowerCase()] ?? "#888888"; }

/* ─── Types ───────────────────────────────────────────────────────────── */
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

/* ─── API fetch ───────────────────────────────────────────────────────── */
const ALL_EVENTS_KEY = ["events", "all"];
async function fetchAllEvents(): Promise<AllEventsResponse> {
  const token = getToken();
  const res = await fetch("/api/events/all", {
    headers: { Authorization: token ? `Bearer ${token}` : "", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function parseDate(s: string): Date {
  try { const d = parseISO(s); return isValid(d) ? d : new Date(s); }
  catch { return new Date(s); }
}

/* ─── Filter config ───────────────────────────────────────────────────── */
const DIM_PILLS = ["environmental","emotional","financial","social","belonging","purpose","physical","academic"];
type TimeKey = "all"|"today"|"tomorrow"|"week"|"weekend"|"month"|"free"|"inperson"|"virtual"|"stuorgs"|"univevents";
const TIME_PILLS: { label: string; value: TimeKey }[] = [
  { label: "Today",            value: "today" },
  { label: "Tomorrow",         value: "tomorrow" },
  { label: "This Week",        value: "week" },
  { label: "This Weekend",     value: "weekend" },
  { label: "This Month",       value: "month" },
  { label: "Free",             value: "free" },
  { label: "In-Person",        value: "inperson" },
  { label: "Virtual",          value: "virtual" },
  { label: "Student Orgs",     value: "stuorgs" },
  { label: "University Events",value: "univevents" },
];

/* ─── Chat suggestions ───────────────────────────────────────────────── */
const SUGGESTIONS = ["Today's events","Free events","Wellness events","Recommend something"];
interface ChatMsg { role: "user"|"assistant"; text: string }

/* ─── Main component ─────────────────────────────────────────────────── */
export default function Events() {
  const { toast } = useToast();
  const qc = useQueryClient();

  // data
  const { data, isLoading, isFetching } = useQuery<AllEventsResponse>({
    queryKey: ALL_EVENTS_KEY,
    queryFn: fetchAllEvents,
    staleTime: 2 * 60 * 1000,
  });
  const rsvpMutation = useRsvpEvent();

  // ui state
  const [tab,           setTab]           = useState<"all"|"saved">("all");
  const [search,        setSearch]        = useState("");
  const [dimFilter,     setDimFilter]     = useState<string[]>([]);
  const [timeFilters,   setTimeFilters]   = useState<TimeKey[]>([]);
  const [saved,         setSaved]         = useState<Set<string>>(new Set());
  const [chatOpen,      setChatOpen]      = useState(false);
  const [chatInput,     setChatInput]     = useState("");
  const [messages,      setMessages]      = useState<ChatMsg[]>([
    { role: "assistant", text: "Hi! Ask me about events happening at Maryville University 🎉" },
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  /* handlers */
  const handleRsvp = (ev: MergedEvent) => {
    if (ev.source === "getinvolvedmu" && ev.externalUrl) {
      window.open(ev.externalUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (!ev.localId) return;
    rsvpMutation.mutate({ id: ev.localId }, {
      onSuccess: (r) => {
        toast({ title: r.rsvped ? "RSVP Confirmed! +10 pts" : "RSVP Cancelled" });
        qc.invalidateQueries({ queryKey: ALL_EVENTS_KEY });
      },
      onError: () => toast({ title: "Failed to update RSVP", variant: "destructive" }),
    });
  };

  const toggleDim = (d: string) =>
    setDimFilter(p => p.includes(d) ? p.filter(x => x !== d) : [...p, d]);

  const toggleTime = (t: TimeKey) =>
    setTimeFilters(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t]);

  const toggleSave = (id: string) =>
    setSaved(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const clearFilters = () => { setSearch(""); setDimFilter([]); setTimeFilters([]); };

  const sendChat = (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMsg = { role: "user", text: text.trim() };
    const lower = text.toLowerCase();
    let reply = "I can help with that! Check out the events listed above.";
    if (lower.includes("today")) reply = `There are ${data?.events?.filter(e => isToday(parseDate(e.eventDate))).length ?? 0} events happening today at Maryville.`;
    else if (lower.includes("free")) reply = "Free events are listed above — look for events without a registration fee on GetInvolvedMU.";
    else if (lower.includes("wellness")) reply = "Wellness events cover Physical, Emotional, Financial and more — use the dimension filters above to find them!";
    else if (lower.includes("recommend")) {
      const pick = data?.events?.[Math.floor(Math.random() * (data?.events?.length ?? 1))];
      reply = pick ? `You might enjoy: "${pick.title}" — ${pick.organizationName || "Maryville University"}` : "Check back soon for personalized recommendations!";
    }
    setMessages(p => [...p, userMsg, { role: "assistant", text: reply }]);
    setChatInput("");
  };

  /* filtered list */
  const allEvents = data?.events ?? [];
  const filtered = useMemo(() => {
    let list = tab === "saved" ? allEvents.filter(e => saved.has(e.id)) : allEvents;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        [e.title, e.description, e.location, e.organizationName].join(" ").toLowerCase().includes(q)
      );
    }
    if (dimFilter.length) list = list.filter(e => dimFilter.includes(e.dimension?.toLowerCase()));
    if (timeFilters.length) {
      list = list.filter(e => {
        const d = parseDate(e.eventDate);
        return timeFilters.every(tf => {
          if (tf === "today")    return isToday(d);
          if (tf === "tomorrow") return isTomorrow(d);
          if (tf === "week")     return isThisWeek(d, { weekStartsOn: 1 });
          if (tf === "weekend")  return isWeekend(d);
          if (tf === "month")    return isThisMonth(d);
          if (tf === "stuorgs")  return e.source === "getinvolvedmu";
          if (tf === "univevents") return e.source === "local";
          return true; // free/inperson/virtual — no field available, skip
        });
      });
    }
    return list;
  }, [allEvents, tab, search, dimFilter, timeFilters, saved]);

  const recommended = useMemo(() => allEvents.slice(0, 8), [allEvents]);
  const isLive = data?.source === "live";
  const activeFilterCount = dimFilter.length + timeFilters.length + (search ? 1 : 0);

  return (
    <div className="min-h-screen" style={{ background: "#fafaf8" }}>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .shimmer-card {
          background: linear-gradient(90deg,#f0f0f0 25%,#e8e8e8 50%,#f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
        }
        .pills-row::-webkit-scrollbar { display: none; }
        .pills-row { scrollbar-width: none; }
        .rec-row::-webkit-scrollbar { display: none; }
        .rec-row { scrollbar-width: none; }
      `}</style>

      <div className="max-w-5xl mx-auto px-4 py-4">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-1">
          <span style={{ fontSize: 13, color: "#888" }}>All events at Maryville University</span>
          <div className="flex items-center gap-2">
            {data && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: isLive ? "#22c55e" : "#f59e0b" }} />
                <span style={{ fontSize: 12, color: "#888" }}>{isLive ? "Live" : "Sample"}</span>
              </div>
            )}
            <button
              onClick={() => qc.invalidateQueries({ queryKey: ALL_EVENTS_KEY })}
              disabled={isFetching}
              className="flex items-center gap-1 px-3 py-1 rounded text-white text-xs font-semibold"
              style={{ background: "#c0392b", opacity: isFetching ? 0.6 : 1 }}
            >
              <RefreshCw className={`w-3 h-3 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex w-full border border-gray-200 rounded mb-4 overflow-hidden" style={{ borderRadius: 0 }}>
          {(["all","saved"] as const).map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex-1 py-2.5 text-sm transition-colors"
              style={{
                fontWeight: tab === t ? 700 : 400,
                background: tab === t ? "#fff" : "#f5f5f5",
                color: tab === t ? "#1a1a1a" : "#888",
                borderRight: i === 0 ? "1px solid #e5e7eb" : "none",
              }}
            >
              {t === "all" ? "All Events" : `Saved (${saved.size})`}
            </button>
          ))}
        </div>

        {/* ── Search ── */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#bbb" }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search all Maryville events..."
            className="w-full py-2.5 pl-10 pr-9 text-sm outline-none"
            style={{ background: "#f5f5f5", borderRadius: 12, border: "none", color: "#1a1a1a" }}
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4" style={{ color: "#888" }} />
            </button>
          )}
        </div>

        {/* ── Dimension pills ── */}
        <div className="pills-row flex gap-2 overflow-x-auto mb-2" style={{ paddingBottom: 2 }}>
          {DIM_PILLS.map(d => {
            const active = dimFilter.includes(d);
            const c = dimColor(d);
            return (
              <button
                key={d}
                onClick={() => toggleDim(d)}
                className="shrink-0 capitalize text-sm font-medium transition-all"
                style={{
                  padding: "5px 14px",
                  borderRadius: 999,
                  border: `1.5px solid ${c}`,
                  background: active ? c : "#fff",
                  color: active ? "#fff" : c,
                  fontSize: 13,
                }}
              >
                {d}
              </button>
            );
          })}
        </div>

        {/* ── Time/type pills ── */}
        <div className="pills-row flex gap-2 overflow-x-auto mb-5 items-center" style={{ paddingBottom: 2 }}>
          {TIME_PILLS.map(({ label, value }) => {
            const active = timeFilters.includes(value);
            return (
              <button
                key={value}
                onClick={() => toggleTime(value)}
                className="shrink-0 text-sm transition-all"
                style={{
                  padding: "5px 14px",
                  borderRadius: 999,
                  border: `1.5px solid ${active ? "#1a1a1a" : "#ddd"}`,
                  background: active ? "#1a1a1a" : "#fff",
                  color: active ? "#fff" : "#888",
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                }}
              >
                {label}
              </button>
            );
          })}
          <span className="shrink-0 ml-auto text-sm" style={{ color: "#bbb", fontSize: 13 }}>
            {activeFilterCount}
          </span>
        </div>

        {/* ── Recommended for You ── */}
        {!isLoading && recommended.length > 0 && (
          <div className="mb-6">
            <div className="flex items-end justify-between mb-2">
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#1a1a1a" }}>Recommended for You</div>
                <div style={{ fontSize: 12, color: "#888" }}>Based on your wellness goals</div>
              </div>
              <button style={{ fontSize: 13, color: "#c0392b", fontWeight: 500 }}>See All</button>
            </div>
            <div className="rec-row flex gap-3 overflow-x-auto" style={{ paddingBottom: 4 }}>
              {recommended.map(ev => {
                let d: Date | null = null;
                try { d = parseDate(ev.eventDate); } catch { /* noop */ }
                const c = dimColor(ev.dimension);
                return (
                  <div
                    key={ev.id}
                    className="shrink-0 cursor-pointer"
                    style={{ width: 160, background: "#fff", borderRadius: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.08)", overflow: "hidden" }}
                    onClick={() => ev.externalUrl && window.open(ev.externalUrl, "_blank", "noopener,noreferrer")}
                  >
                    <div style={{ height: 100, background: c }} />
                    <div style={{ padding: "8px 10px 10px" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a1a", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {ev.title}
                      </div>
                      {d && isValid(d) && (
                        <div style={{ fontSize: 11, color: "#888", marginTop: 3 }}>
                          {format(d, "EEE · h:mm a")}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Cards grid ── */}
        {isLoading ? (
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shimmer-card" style={{ height: 240, borderRadius: 12 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div style={{ width: 72, height: 72, borderRadius: "50%", background: "#f0f0f0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
              🗓️
            </div>
            <div style={{ fontSize: 16, color: "#888" }}>No events found</div>
            <div style={{ fontSize: 13, color: "#bbb" }}>Try adjusting your filters</div>
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="mt-1 px-5 py-2 rounded-full text-sm font-semibold text-white"
                style={{ background: "#c0392b" }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {filtered.map(ev => {
              const isExternal = ev.source === "getinvolvedmu";
              const c = dimColor(ev.dimension);
              const isSaved = saved.has(ev.id);
              let d: Date | null = null;
              try { d = parseDate(ev.eventDate); } catch { /* noop */ }

              return (
                <div
                  key={ev.id}
                  data-testid="event-card"
                  className="flex flex-col"
                  style={{ background: "#fff", borderRadius: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.08)", overflow: "hidden" }}
                >
                  {/* Color band / image */}
                  {ev.imagePath ? (
                    <img
                      src={`https://getinvolvedmu.maryville.edu${ev.imagePath}`}
                      alt={ev.title}
                      style={{ height: 140, width: "100%", objectFit: "cover" }}
                      onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  ) : (
                    <div style={{ height: 140, background: c }} />
                  )}

                  {/* Badges row */}
                  <div className="flex items-center gap-1.5 flex-wrap" style={{ padding: "10px 14px 0" }}>
                    <span
                      className="text-white text-xs font-bold uppercase"
                      style={{ padding: "2px 9px", borderRadius: 999, background: c, fontSize: 11 }}
                    >
                      {ev.dimension || "General"}
                    </span>
                    {d && isValid(d) && (
                      <span style={{ padding: "2px 9px", borderRadius: 999, background: "#f0f0f0", color: "#555", fontSize: 11, fontWeight: 500 }}>
                        {format(d, "EEE, MMM d · h:mm a")}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex-1" style={{ padding: "8px 14px 0" }}>
                    <div style={{ fontSize: 16, fontWeight: 600, color: "#1a1a1a", marginBottom: 4, lineHeight: 1.3 }}>
                      {ev.title}
                    </div>
                    {ev.organizationName && (
                      <div style={{ fontSize: 12, color: "#888" }}>Hosted by: {ev.organizationName}</div>
                    )}
                    <div className="flex items-center gap-1 mt-1" style={{ fontSize: 12, color: "#888" }}>
                      📍 <span className="truncate">{ev.location || "Maryville University"}</span>
                    </div>
                    {/* Source badge */}
                    <div className="mt-2">
                      {isExternal ? (
                        <span className="text-white font-bold" style={{ fontSize: 9, padding: "2px 7px", borderRadius: 999, background: "#2563eb", letterSpacing: "0.05em" }}>
                          GETINVOLVEDMU
                        </span>
                      ) : (
                        <span className="text-white font-bold" style={{ fontSize: 9, padding: "2px 7px", borderRadius: 999, background: "#c0392b", letterSpacing: "0.05em" }}>
                          MU WELLNESS
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div
                    className="flex items-center justify-between mt-3"
                    style={{ padding: "10px 14px 12px", borderTop: "1px solid #f0f0f0" }}
                  >
                    <button
                      onClick={() => toggleSave(ev.id)}
                      className="flex items-center gap-1.5 text-sm"
                      style={{ color: isSaved ? "#c0392b" : "#888", background: "none", border: "none" }}
                    >
                      <Heart className="w-4 h-4" style={{ fill: isSaved ? "#c0392b" : "none", stroke: isSaved ? "#c0392b" : "#888" }} />
                      {isSaved ? "Saved" : "Save"}
                    </button>
                    <button
                      data-testid="btn-rsvp"
                      onClick={() => handleRsvp(ev)}
                      disabled={!isExternal && rsvpMutation.isPending}
                      className="text-sm font-medium"
                      style={{ color: "#c0392b", background: "none", border: "none" }}
                    >
                      {isExternal ? "Details →" : ev.hasRsvped ? "✓ Going" : "RSVP →"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Ask About Events FAB ── */}
      <div
        className="fixed flex flex-col items-center gap-1 cursor-pointer z-40"
        style={{ bottom: 120, right: 20 }}
        onClick={() => setChatOpen(true)}
      >
        <div
          className="flex items-center justify-center"
          style={{ width: 52, height: 52, borderRadius: "50%", background: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.15)" }}
        >
          <MessageCircle className="w-5 h-5" style={{ color: "#c0392b" }} />
          <Sparkles className="w-3 h-3 absolute" style={{ color: "#f59e0b", marginLeft: 14, marginBottom: 14 }} />
        </div>
        <span style={{ fontSize: 10, color: "#888", textAlign: "center", whiteSpace: "nowrap" }}>Ask about events</span>
      </div>

      {/* ── Chat Drawer ── */}
      {chatOpen && (
        <div className="fixed inset-0 z-50" style={{ background: "rgba(0,0,0,0.35)" }} onClick={() => setChatOpen(false)}>
          <div
            className="absolute bottom-0 left-0 right-0 flex flex-col"
            style={{ height: "65%", background: "#fff", borderRadius: "16px 16px 0 0" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 cursor-pointer" onClick={() => setChatOpen(false)}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: "#e5e7eb" }} />
            </div>

            {/* Drawer header */}
            <div className="px-5 pb-3">
              <div style={{ fontSize: 16, fontWeight: 700, color: "#1a1a1a" }}>Find Your Event</div>
              <div style={{ fontSize: 12, color: "#888" }}>Ask me what's happening on campus</div>
            </div>

            {/* Suggestion chips */}
            <div className="pills-row flex gap-2 overflow-x-auto px-5 pb-3" style={{ paddingBottom: 8 }}>
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => sendChat(s)}
                  className="shrink-0 text-xs px-3 py-1.5 rounded-full"
                  style={{ background: "#fef2f2", color: "#c0392b", border: "1px solid #fecaca", fontWeight: 500 }}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 space-y-3 py-2">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    style={{
                      maxWidth: "78%",
                      padding: "9px 13px",
                      borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                      background: m.role === "user" ? "#c0392b" : "#f5f5f5",
                      color: m.role === "user" ? "#fff" : "#1a1a1a",
                      fontSize: 14,
                      lineHeight: 1.4,
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="px-4 pb-5 pt-2 flex gap-2 items-center" style={{ borderTop: "1px solid #f0f0f0" }}>
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendChat(chatInput)}
                placeholder="Ask about events…"
                className="flex-1 text-sm outline-none px-4 py-2.5"
                style={{ background: "#f5f5f5", borderRadius: 24, border: "none", color: "#1a1a1a" }}
              />
              <button
                onClick={() => sendChat(chatInput)}
                className="flex items-center justify-center shrink-0"
                style={{ width: 40, height: 40, borderRadius: "50%", background: "#c0392b" }}
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Responsive grid breakpoints via inline style override ── */}
      <style>{`
        @media (max-width: 640px) {
          [data-testid="event-card"] { grid-column: span 3; }
          .grid { grid-template-columns: 1fr !important; }
        }
        @media (min-width: 641px) and (max-width: 768px) {
          .grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>
    </div>
  );
}
