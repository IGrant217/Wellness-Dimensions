import { useState, useEffect, useRef } from "react";
import { Loader2, BookOpen, ExternalLink, Plus, X, Star, Clock, Play, Pause, Square } from "lucide-react";
import { useGetDimensionScores, useLogDimensionScore, getGetDimensionScoresQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, parseISO, differenceInDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  useDeadlines, useCreateDeadline, useDeleteDeadline,
  useClasses, useCreateClass, useDeleteClass,
  useStudySessions, useAcademicStats, useCreateStudySession,
} from "@/hooks/use-academic";
import type { ClassItem } from "@/hooks/use-academic";

// ─── Quick Access Links ───────────────────────────────────────────────────────

const QUICK_ACCESS = [
  { icon: "📖", title: "Canvas", subtitle: "Coursework & assignments", url: "https://canvas.maryville.edu" },
  { icon: "🌐", title: "Tutor.com", subtitle: "24/7 academic support", url: "https://tutor.com" },
  { icon: "👥", title: "Get Involved", subtitle: "Clubs & organizations", url: "https://getinvolvedmu.maryville.edu" },
  { icon: "🔒", title: "Okta Login", subtitle: "Single sign-on portal", url: "https://maryville.okta.com" },
];

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const TIME_SLOTS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
const CLASS_COLORS = ["#C8102E", "#374151", "#2196F3", "#4CAF50", "#9C27B0", "#FF5722", "#009688"];

type Tab = "overview" | "classes" | "study";
type ClassView = "week" | "list";

// ─── OVERVIEW TAB ────────────────────────────────────────────────────────────

function OverviewTab() {
  const { toast } = useToast();
  const { data: deadlines, isLoading } = useDeadlines();
  const createDeadline = useCreateDeadline();
  const deleteDeadline = useDeleteDeadline();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ assignmentName: "", courseCode: "", dueDate: "" });

  const stressLevel = (() => {
    const count = deadlines?.filter(d => differenceInDays(new Date(d.dueDate), new Date()) <= 7).length ?? 0;
    if (count >= 4) return { label: "High Stress 🔥", color: "bg-red-50 border-red-200 text-red-800", msg: "You have many deadlines soon. Prioritize and reach out to your RA or academic advisor." };
    if (count >= 2) return { label: "Medium Stress ⚠️", color: "bg-yellow-50 border-yellow-200 text-yellow-800", msg: "A few things due soon. Plan your time carefully and avoid cramming." };
    return { label: "Low Stress 📈", color: "bg-green-50 border-green-200 text-green-800", msg: "Great! Maintain your current pace and stay proactive." };
  })();

  const handleSave = () => {
    if (!form.assignmentName || !form.courseCode || !form.dueDate) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    createDeadline.mutate(form, {
      onSuccess: () => { toast({ title: "Deadline added!" }); setOpen(false); setForm({ assignmentName: "", courseCode: "", dueDate: "" }); },
    });
  };

  return (
    <div className="space-y-8">
      {/* Quick Access */}
      <div>
        <h2 className="text-lg font-bold mb-4">Quick Access</h2>
        <div className="grid grid-cols-2 gap-3">
          {QUICK_ACCESS.map(link => (
            <a
              key={link.title}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 bg-white rounded-xl p-4 border border-rose-100 hover:shadow-md hover:border-primary/30 transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-xl shrink-0">
                {link.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="font-bold text-sm truncate">{link.title}</p>
                  <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground truncate">{link.subtitle}</p>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Academic Stress Tracker */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold">Academic Stress Tracker</h2>
            <p className="text-xs text-muted-foreground">Monitor your workload and plan ahead</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-primary text-white">
                <Plus className="w-4 h-4 mr-1" /> Add Deadline
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Deadline</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <Label>Assignment Name</Label>
                  <Input value={form.assignmentName} onChange={e => setForm(f => ({ ...f, assignmentName: e.target.value }))} placeholder="Research Paper" />
                </div>
                <div>
                  <Label>Course Code</Label>
                  <Input value={form.courseCode} onChange={e => setForm(f => ({ ...f, courseCode: e.target.value }))} placeholder="PSY 301" />
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
                <Button className="w-full" onClick={handleSave} disabled={createDeadline.isPending}>
                  {createDeadline.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className={`rounded-xl border p-4 mb-4 ${stressLevel.color}`}>
          <p className="font-bold">{stressLevel.label}</p>
          <p className="text-sm mt-1">{stressLevel.msg}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="animate-spin w-6 h-6 text-muted-foreground" /></div>
        ) : deadlines && deadlines.length > 0 ? (
          <div className="space-y-2">
            {deadlines.map(d => {
              const daysLeft = differenceInDays(new Date(d.dueDate), new Date());
              const urgent = daysLeft <= 3;
              return (
                <div key={d.id} className="flex items-center justify-between bg-white rounded-xl border border-border p-3 hover:shadow-sm transition-shadow">
                  <div>
                    <p className="font-bold text-sm">{d.assignmentName}</p>
                    <p className="text-xs text-muted-foreground">{d.courseCode}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{d.dueDate}</p>
                      <Badge variant="outline" className={urgent ? "border-red-300 text-red-700 bg-red-50" : "border-gray-200 text-gray-500"}>
                        {daysLeft < 0 ? `Overdue by ${Math.abs(daysLeft)}d` : `Due in ${daysLeft}d`}
                      </Badge>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteDeadline.mutate(d.id)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-6 text-sm">No deadlines yet. Add one above!</p>
        )}
      </div>

      {/* 30-Day Academic Wellness Chart */}
      <AcademicChart />
    </div>
  );
}

function AcademicChart() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [score, setScore] = useState([5]);
  const { data: scores, isLoading } = useGetDimensionScores(
    { dimension: "intellectual", days: 30 },
    { query: { queryKey: getGetDimensionScoresQueryKey({ dimension: "intellectual", days: 30 }) } }
  );
  const logMutation = useLogDimensionScore();

  const chartData = scores?.map(s => ({
    date: format(parseISO(s.date), "MMM d"),
    score: s.score
  })).reverse() ?? [];

  const handleLog = () => {
    logMutation.mutate({ data: { dimension: "intellectual", score: score[0] } }, {
      onSuccess: () => {
        toast({ title: "Score logged!" });
        queryClient.invalidateQueries({ queryKey: getGetDimensionScoresQueryKey() });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Intellectual Wellness — 30-Day Progress</CardTitle>
        <CardDescription>How intellectually stimulated and academically on-track do you feel?</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <Slider value={score} onValueChange={setScore} max={10} min={1} step={1} className="mb-4" />
          <div className="flex justify-between items-center text-sm font-medium mb-4">
            <span className="text-muted-foreground">Struggling (1)</span>
            <span className="text-2xl font-bold text-primary">{score[0]}/10</span>
            <span className="text-muted-foreground">Thriving (10)</span>
          </div>
          <Button className="w-full" onClick={handleLog} disabled={logMutation.isPending}>
            {logMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Log Today's Score
          </Button>
        </div>
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
        ) : chartData.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">Log your first score to see your chart!</p>
        ) : (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickMargin={8} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
                <Line type="monotone" dataKey="score" stroke="#2196F3" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── CLASSES TAB ─────────────────────────────────────────────────────────────

function ClassesTab() {
  const { toast } = useToast();
  const { data: classes, isLoading } = useClasses();
  const createClass = useCreateClass();
  const deleteClass = useDeleteClass();
  const [view, setView] = useState<ClassView>("week");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ courseName: "", courseCode: "", room: "", days: [] as string[], startTime: "09:00", endTime: "10:00", color: "#C8102E" });

  const toggleDay = (day: string) => {
    setForm(f => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter(d => d !== day) : [...f.days, day]
    }));
  };

  const handleSave = () => {
    if (!form.courseName || !form.courseCode || !form.room || form.days.length === 0) {
      toast({ title: "Please fill in all fields and select at least one day", variant: "destructive" });
      return;
    }
    createClass.mutate(
      { ...form, days: form.days.join(",") },
      {
        onSuccess: () => {
          toast({ title: "Class added!" });
          setOpen(false);
          setForm({ courseName: "", courseCode: "", room: "", days: [], startTime: "09:00", endTime: "10:00", color: "#C8102E" });
        },
      }
    );
  };

  const getClassForSlot = (day: string, time: string, cls: ClassItem) => {
    const days = cls.days.split(",");
    if (!days.includes(day)) return false;
    return cls.startTime === time;
  };

  const timeToRow = (time: string) => TIME_SLOTS.indexOf(time);
  const spanRows = (start: string, end: string) => {
    const s = timeToRow(start);
    const e = TIME_SLOTS.findIndex(t => t >= end);
    return Math.max(1, e - s);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Class Schedule</h2>
          <p className="text-xs text-muted-foreground">Your weekly academic calendar</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg overflow-hidden border border-border">
            <button
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${view === "week" ? "bg-primary text-white" : "bg-white text-muted-foreground hover:bg-muted"}`}
              onClick={() => setView("week")}
            >Week View</button>
            <button
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${view === "list" ? "bg-primary text-white" : "bg-white text-muted-foreground hover:bg-muted"}`}
              onClick={() => setView("list")}
            >List View</button>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-primary text-white"><Plus className="w-4 h-4 mr-1" /> Add Class</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Class</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div><Label>Course Name</Label><Input value={form.courseName} onChange={e => setForm(f => ({ ...f, courseName: e.target.value }))} placeholder="Psychology" /></div>
                <div><Label>Course Code</Label><Input value={form.courseCode} onChange={e => setForm(f => ({ ...f, courseCode: e.target.value }))} placeholder="PSY 101" /></div>
                <div><Label>Room</Label><Input value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} placeholder="Walker Hall 205" /></div>
                <div>
                  <Label>Days</Label>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {[["M", "Monday"], ["T", "Tuesday"], ["W", "Wednesday"], ["Th", "Thursday"], ["F", "Friday"]].map(([abbr, full]) => (
                      <button
                        key={full}
                        onClick={() => toggleDay(full)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${form.days.includes(full) ? "bg-primary text-white border-primary" : "bg-white text-muted-foreground border-border"}`}
                      >{abbr}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} /></div>
                  <div><Label>End Time</Label><Input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} /></div>
                </div>
                <div>
                  <Label>Color</Label>
                  <div className="flex gap-2 mt-1">
                    {CLASS_COLORS.map(c => (
                      <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                        className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <Button className="w-full" onClick={handleSave} disabled={createClass.isPending}>
                  {createClass.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Class
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
      ) : view === "week" ? (
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-6 gap-1 mb-1">
              <div className="text-xs text-muted-foreground text-center py-1"></div>
              {WEEK_DAYS.map(d => (
                <div key={d} className="text-xs font-semibold text-center py-1 text-muted-foreground">{d.slice(0, 3)}</div>
              ))}
            </div>
            {TIME_SLOTS.map(time => (
              <div key={time} className="grid grid-cols-6 gap-1 mb-1 min-h-[52px]">
                <div className="text-xs text-muted-foreground text-right pr-2 pt-1">{time}</div>
                {WEEK_DAYS.map(day => {
                  const cls = classes?.find(c => getClassForSlot(day, time, c));
                  return (
                    <div key={day} className="relative bg-muted/20 rounded-md min-h-[52px]">
                      {cls && (
                        <div
                          className="absolute inset-0.5 rounded-md flex flex-col justify-center px-2 text-white overflow-hidden"
                          style={{
                            backgroundColor: cls.color,
                            minHeight: `${spanRows(cls.startTime, cls.endTime) * 52}px`,
                          }}
                        >
                          <p className="font-bold text-xs leading-tight truncate">{cls.courseCode}</p>
                          <p className="text-[10px] opacity-80 truncate">{cls.room}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {classes?.length === 0 && <p className="text-center text-muted-foreground py-8 text-sm">No classes added yet.</p>}
          {classes?.map(cls => (
            <div key={cls.id} className="flex items-center justify-between bg-white rounded-xl border border-border p-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-10 rounded-full shrink-0" style={{ backgroundColor: cls.color }} />
                <div>
                  <p className="font-bold text-sm">{cls.courseName} <span className="text-muted-foreground font-normal">({cls.courseCode})</span></p>
                  <p className="text-xs text-muted-foreground">{cls.days.replace(/,/g, ", ")} · {cls.startTime}–{cls.endTime} · {cls.room}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteClass.mutate(cls.id)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── STUDY TRACKER TAB ───────────────────────────────────────────────────────

function StudyTrackerTab() {
  const { toast } = useToast();
  const { data: sessions, isLoading: sessionsLoading } = useStudySessions();
  const { data: stats, isLoading: statsLoading } = useAcademicStats();
  const createSession = useCreateStudySession();

  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [focusRating, setFocusRating] = useState(0);
  const [subject, setSubject] = useState("");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running && !paused) {
      intervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, paused]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const handleEnd = () => {
    setRunning(false);
    setPaused(false);
    setShowRating(true);
  };

  const handleSaveSession = () => {
    if (!subject || focusRating === 0) {
      toast({ title: "Please fill in subject and rating", variant: "destructive" });
      return;
    }
    const durationMinutes = Math.max(1, Math.round(elapsed / 60));
    createSession.mutate({ subject, durationMinutes, focusRating, sessionType: "Solo Study" }, {
      onSuccess: () => {
        toast({ title: "Study session saved!" });
        setShowRating(false);
        setElapsed(0);
        setFocusRating(0);
        setSubject("");
      }
    });
  };

  const formatSessionDate = (date: string) => {
    const d = new Date(date);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return "Today";
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return format(d, "MMM d");
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {statsLoading ? (
          <div className="col-span-3 flex justify-center py-4"><Loader2 className="animate-spin w-6 h-6 text-primary" /></div>
        ) : (
          <>
            <Card>
              <CardContent className="pt-4 pb-3 text-center">
                <Clock className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
                <p className="text-2xl font-black text-primary">{stats?.totalMinutes ?? 0}m</p>
                <p className="text-xs text-muted-foreground">Total study time</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3 text-center">
                <BookOpen className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
                <p className="text-2xl font-black">{stats?.sessionCount ?? 0}</p>
                <p className="text-xs text-muted-foreground">Study sessions</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3 text-center">
                <Star className="w-5 h-5 text-green-500 mx-auto mb-1" />
                <p className="text-2xl font-black text-green-600">{stats?.avgFocus ?? 0}/5</p>
                <p className="text-xs text-muted-foreground">Average focus</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Timer */}
      <Card>
        <CardContent className="pt-8 pb-6 flex flex-col items-center gap-4">
          <div className="text-6xl font-black text-primary tabular-nums">
            {formatTime(elapsed)}
          </div>
          <p className="text-sm text-muted-foreground">
            {!running && !showRating ? "Ready to start" : paused ? "Paused" : "Session in progress..."}
          </p>
          {showRating ? (
            <div className="w-full max-w-xs space-y-4">
              <div>
                <Label>Subject</Label>
                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Psychology 101" />
              </div>
              <div>
                <Label>Focus Rating</Label>
                <div className="flex gap-1 mt-1">
                  {[1, 2, 3, 4, 5].map(r => (
                    <button key={r} onClick={() => setFocusRating(r)} className="text-2xl">
                      {r <= focusRating ? "⭐" : "☆"}
                    </button>
                  ))}
                </div>
              </div>
              <Button className="w-full" onClick={handleSaveSession} disabled={createSession.isPending}>
                {createSession.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Session
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {!running ? (
                <Button className="bg-primary text-white" onClick={() => { setRunning(true); setPaused(false); }}>
                  <Play className="w-4 h-4 mr-2" /> Start Session
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => setPaused(p => !p)}>
                    {paused ? <><Play className="w-4 h-4 mr-1" /> Resume</> : <><Pause className="w-4 h-4 mr-1" /> Pause</>}
                  </Button>
                  <Button variant="destructive" onClick={handleEnd}>
                    <Square className="w-4 h-4 mr-1" /> End Session
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Sessions */}
      <div>
        <h3 className="font-bold mb-3">Recent Sessions</h3>
        {sessionsLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="animate-spin w-6 h-6 text-muted-foreground" /></div>
        ) : sessions && sessions.length > 0 ? (
          <div className="space-y-2">
            {sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between bg-white rounded-xl border border-border p-3">
                <div>
                  <p className="font-bold text-sm">{s.subject}</p>
                  <p className="text-xs text-muted-foreground">{s.sessionType} · {formatSessionDate(s.createdAt)}</p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <div>
                    <p className="text-sm font-bold text-primary">{s.durationMinutes}m</p>
                    <p className="text-xs text-muted-foreground">Focus: {s.focusRating}/5</p>
                  </div>
                  <span className="text-lg">🏅</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-6 text-sm">No sessions yet. Start a study session above!</p>
        )}
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function Academic() {
  const [tab, setTab] = useState<Tab>("overview");

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "classes", label: "Classes", icon: "📅" },
    { id: "study", label: "Study Tracker", icon: "⏱" },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
          <BookOpen className="h-8 w-8" />
          Academic & Intellectual Wellness
        </h1>
        <p className="text-muted-foreground mt-1">Grow your mind, manage your studies, and track your progress.</p>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-2 mb-6 bg-muted/50 p-1 rounded-xl">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
              tab === t.id ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "classes" && <ClassesTab />}
      {tab === "study" && <StudyTrackerTab />}
    </div>
  );
}
