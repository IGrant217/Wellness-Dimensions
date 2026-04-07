import { useState, useEffect, useRef } from "react";
import { Loader2, BookOpen, ExternalLink, Plus, X, Star, Clock, Play, Pause, Square, TrendingUp, AlertTriangle, Clock3 } from "lucide-react";
import {
  useGetDimensionScores, useLogDimensionScore, getGetDimensionScoresQueryKey,
  useGetAcademicResources, useGetDeadlines, useCreateDeadline, useDeleteDeadline,
  useGetClasses, useCreateClass, useDeleteClass,
  useGetStudySessions, useGetAcademicStats, useCreateStudySession,
  getGetDeadlinesQueryKey, getGetClassesQueryKey, getGetStudySessionsQueryKey, getGetAcademicStatsQueryKey,
  type ClassItem,
} from "@workspace/api-client-react";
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

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const TIME_SLOTS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
const CLASS_COLORS = ["#C8102E", "#374151", "#2196F3", "#4CAF50", "#9C27B0", "#FF5722", "#009688"];

function fmt12h(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "pm" : "am";
  const hour = h % 12 || 12;
  return m === 0 ? `${hour}${ampm}` : `${hour}:${String(m).padStart(2, "0")}${ampm}`;
}

type Tab = "overview" | "classes" | "study";
type ClassView = "week" | "list";

/* ─── card shell ─────────────────────────────────────────────────────── */
function ACard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={className}
      style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", padding: "20px 24px", marginBottom: 16 }}
    >
      {children}
    </div>
  );
}

/* ─── Add Deadline Modal ─────────────────────────────────────────────── */
function AddDeadlineModal({ open, onClose, onSave, isPending }: {
  open: boolean; onClose: () => void;
  onSave: (form: { assignmentName: string; courseCode: string; dueDate: string; priority: string }) => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState({ assignmentName: "", courseCode: "", dueDate: "", priority: "Low" });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.5)" }}
      onClick={onClose}
    >
      <div
        style={{ width: 400, background: "#fff", borderRadius: 16, padding: 28, boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a", marginBottom: 20 }}>Add Deadline</div>
        <div className="space-y-4">
          <div>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#555", display: "block", marginBottom: 6 }}>Assignment Name</label>
            <input
              value={form.assignmentName}
              onChange={e => setForm(f => ({ ...f, assignmentName: e.target.value }))}
              placeholder="Research Paper"
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#555", display: "block", marginBottom: 6 }}>Course Code</label>
            <input
              value={form.courseCode}
              onChange={e => setForm(f => ({ ...f, courseCode: e.target.value }))}
              placeholder="PSY 301"
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#555", display: "block", marginBottom: 6 }}>Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#555", display: "block", marginBottom: 6 }}>Priority</label>
            <select
              value={form.priority}
              onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, outline: "none", background: "#fff", boxSizing: "border-box" }}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", color: "#555", fontSize: 14, fontWeight: 500, cursor: "pointer" }}
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={isPending}
            style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "none", background: "#c0392b", color: "#fff", fontSize: 14, fontWeight: 500, cursor: "pointer", opacity: isPending ? 0.7 : 1 }}
          >
            {isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Overview Tab ───────────────────────────────────────────────────── */
function OverviewTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: resources, isLoading: resourcesLoading } = useGetAcademicResources();
  const { data: deadlines, isLoading: deadlinesLoading } = useGetDeadlines();
  const createDeadline = useCreateDeadline();
  const deleteDeadline = useDeleteDeadline();
  const [modalOpen, setModalOpen] = useState(false);

  const stressLevel = (() => {
    const count = deadlines?.filter(d => differenceInDays(new Date(d.dueDate), new Date()) <= 7).length ?? 0;
    if (count >= 4) return {
      label: "High Stress", msg: "You have many deadlines soon. Prioritize and reach out to your RA or academic advisor.",
      bg: "#fff5f5", iconBg: "#fecaca", iconColor: "#c0392b", textColor: "#c0392b", icon: "high",
    };
    if (count >= 2) return {
      label: "Medium Stress", msg: "A few things due soon. Plan your time carefully and avoid cramming.",
      bg: "#fffbf0", iconBg: "#fde68a", iconColor: "#D4820A", textColor: "#D4820A", icon: "medium",
    };
    return {
      label: "Low Stress", msg: "Great! Maintain your current pace and stay proactive.",
      bg: "#f0faf4", iconBg: "#bbf7d0", iconColor: "#27825A", textColor: "#27825A", icon: "low",
    };
  })();

  const upcomingCount = deadlines?.filter(d => differenceInDays(new Date(d.dueDate), new Date()) >= 0).length ?? 0;

  const thisWeekDeadlines = deadlines?.filter(d => {
    const days = differenceInDays(new Date(d.dueDate), new Date());
    return days >= 0 && days <= 7;
  }) ?? [];

  const handleSave = (form: { assignmentName: string; courseCode: string; dueDate: string; priority: string }) => {
    if (!form.assignmentName || !form.courseCode || !form.dueDate) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    createDeadline.mutate({ data: { assignmentName: form.assignmentName, courseCode: form.courseCode, dueDate: form.dueDate } }, {
      onSuccess: () => {
        toast({ title: "Deadline added!" });
        queryClient.invalidateQueries({ queryKey: getGetDeadlinesQueryKey() });
        setModalOpen(false);
      },
    });
  };

  const handleDelete = (id: number) => {
    deleteDeadline.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDeadlinesQueryKey() }),
    });
  };

  return (
    <div>
      <AddDeadlineModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        isPending={createDeadline.isPending}
      />

      {/* Quick Access */}
      {!resourcesLoading && resources && resources.length > 0 && (
        <ACard>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1a1a", marginBottom: 12 }}>Quick Access</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {resources.map(link => (
              <a
                key={link.title}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 10, border: "1px solid #f0f0f0", background: "#fafafa", textDecoration: "none", transition: "box-shadow 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.08)")}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}
              >
                <div style={{ width: 36, height: 36, borderRadius: 8, background: "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                  {link.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a1a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {link.title}
                  </div>
                  <div style={{ fontSize: 11, color: "#888", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {link.subtitle}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </ACard>
      )}

      {/* Quick Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
        {[
          { label: "GPA", value: "3.8", sub: "current semester" },
          { label: "Deadlines", value: String(upcomingCount), sub: "upcoming" },
          { label: "Sessions", value: String(deadlines?.length ?? 0), sub: "logged" },
        ].map(stat => (
          <div key={stat.label} style={{ background: "#fff", borderRadius: 10, padding: "14px 16px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: 11, color: "#aaa", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{stat.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1a1a", lineHeight: 1 }}>{stat.value}</div>
            <div style={{ fontSize: 11, color: "#aaa", marginTop: 3 }}>{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Academic Stress Tracker Card */}
      <ACard>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#1a1a1a" }}>Academic Stress Tracker</div>
            <div style={{ fontSize: 13, color: "#888", marginTop: 2 }}>Monitor your workload and plan ahead</div>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#c0392b", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap" }}
          >
            + Add Deadline
          </button>
        </div>

        {/* Stress Banner */}
        <div style={{ background: stressLevel.bg, borderRadius: 10, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: stressLevel.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {stressLevel.icon === "low" && <TrendingUp style={{ width: 16, height: 16, color: stressLevel.iconColor }} />}
            {stressLevel.icon === "medium" && <AlertTriangle style={{ width: 16, height: 16, color: stressLevel.iconColor }} />}
            {stressLevel.icon === "high" && <AlertTriangle style={{ width: 16, height: 16, color: stressLevel.iconColor }} />}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: stressLevel.textColor }}>{stressLevel.label}</div>
            <div style={{ fontSize: 13, color: "#555", marginTop: 2 }}>{stressLevel.msg}</div>
          </div>
        </div>

        {/* Deadline items */}
        {deadlinesLoading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
            <Loader2 className="animate-spin w-6 h-6" style={{ color: "#c0392b" }} />
          </div>
        ) : deadlines && deadlines.length > 0 ? (
          <div>
            {deadlines.map(d => {
              const daysLeft = differenceInDays(new Date(d.dueDate), new Date());
              const urgent = daysLeft <= 3;
              const dateLabel = (() => {
                try { return format(parseISO(d.dueDate), "MMM d"); } catch { return d.dueDate; }
              })();
              return (
                <div
                  key={d.id}
                  style={{ background: "#fafafa", border: "1px solid #f0f0f0", borderRadius: 10, padding: "12px 16px", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1a1a" }}>{d.assignmentName}</span>
                      <span style={{ fontSize: 11, color: "#666", background: "#f0f0f0", padding: "2px 8px", borderRadius: 6 }}>{d.courseCode}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#888" }}>
                      <span>📅 {dateLabel}</span>
                      <span style={{ color: "#ddd" }}>•</span>
                      <span style={{ color: daysLeft < 0 ? "#c0392b" : urgent ? "#c0392b" : "#888", fontWeight: daysLeft < 0 || urgent ? 500 : 400 }}>
                        {daysLeft < 0 ? `Overdue by ${Math.abs(daysLeft)} days` : daysLeft === 0 ? "Due today" : `Due in ${daysLeft} days`}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(d.id)}
                    style={{ color: "#aaa", background: "none", border: "none", fontSize: 18, cursor: "pointer", lineHeight: 1, padding: "0 4px" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#555")}
                    onMouseLeave={e => (e.currentTarget.style.color = "#aaa")}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: 14, color: "#888", marginBottom: 10 }}>No deadlines added yet</div>
            <button
              onClick={() => setModalOpen(true)}
              style={{ padding: "7px 16px", borderRadius: 8, border: "none", background: "#c0392b", color: "#fff", fontSize: 13, cursor: "pointer" }}
            >
              + Add your first deadline
            </button>
          </div>
        )}
      </ACard>

      {/* This Week's Deadlines Card */}
      <ACard>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <Clock3 style={{ width: 20, height: 20, color: "#c0392b" }} />
          <span style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>This Week's Deadlines</span>
        </div>

        {deadlinesLoading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
            <Loader2 className="animate-spin w-6 h-6" style={{ color: "#c0392b" }} />
          </div>
        ) : thisWeekDeadlines.length === 0 ? (
          <div style={{ textAlign: "center", color: "#aaa", fontSize: 13, padding: "20px 0" }}>
            No deadlines this week 🎉
          </div>
        ) : (
          <div>
            {thisWeekDeadlines.map((d, i) => {
              const daysLeft = differenceInDays(new Date(d.dueDate), new Date());
              const dotColor = daysLeft <= 3 ? "#c0392b" : daysLeft <= 7 ? "#D4820A" : "#ccc";
              const dateLabel = (() => {
                try { return format(parseISO(d.dueDate), "MMM d"); } catch { return d.dueDate; }
              })();
              return (
                <div
                  key={d.id}
                  style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 4px", borderBottom: i < thisWeekDeadlines.length - 1 ? "1px solid #f5f5f5" : "none" }}
                >
                  <div style={{ width: 12, height: 12, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: "#1a1a1a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.assignmentName}</div>
                    <div style={{ fontSize: 12, color: "#888" }}>{d.courseCode}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 13, color: "#1a1a1a" }}>{dateLabel}</div>
                    <div style={{ fontSize: 12, color: daysLeft < 0 ? "#c0392b" : "#888" }}>
                      {daysLeft < 0 ? `${daysLeft} days` : `${daysLeft} day${daysLeft !== 1 ? "s" : ""}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Canvas Connect Banner */}
        <div
          onClick={() => toast({ title: "Canvas integration coming soon!" })}
          style={{ marginTop: 16, background: "#f5f5f5", borderRadius: 8, padding: "12px 16px", textAlign: "center", fontSize: 13, color: "#888", cursor: "pointer", transition: "background 0.15s" }}
          onMouseEnter={e => (e.currentTarget.style.background = "#eeeeee")}
          onMouseLeave={e => (e.currentTarget.style.background = "#f5f5f5")}
        >
          Connect Canvas for automatic assignment sync
        </div>
      </ACard>

      <AcademicChart />
    </div>
  );
}

/* ─── AcademicChart — unchanged ──────────────────────────────────────── */
function AcademicChart() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [score, setScore] = useState([5]);
  const { data: scores, isLoading } = useGetDimensionScores(
    { dimension: "academic", days: 30 },
    { query: { queryKey: getGetDimensionScoresQueryKey({ dimension: "academic", days: 30 }) } }
  );
  const logMutation = useLogDimensionScore();

  const chartData = scores?.map(s => ({
    date: format(parseISO(s.date), "MMM d"),
    score: s.score
  })).reverse() ?? [];

  const handleLog = () => {
    logMutation.mutate({ data: { dimension: "academic", score: score[0] } }, {
      onSuccess: () => {
        toast({ title: "Score logged!" });
        queryClient.invalidateQueries({ queryKey: getGetDimensionScoresQueryKey() });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Academic Wellness — 30-Day Progress</CardTitle>
        <CardDescription>How engaged and on-track do you feel academically?</CardDescription>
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

/* ─── Classes Tab — unchanged ─────────────────────────────────────────── */
function ClassesTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: classes, isLoading } = useGetClasses();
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
      { data: { courseName: form.courseName, courseCode: form.courseCode, room: form.room, days: form.days.join(","), startTime: form.startTime, endTime: form.endTime, color: form.color } },
      {
        onSuccess: () => {
          toast({ title: "Class added!" });
          queryClient.invalidateQueries({ queryKey: getGetClassesQueryKey() });
          setOpen(false);
          setForm({ courseName: "", courseCode: "", room: "", days: [], startTime: "09:00", endTime: "10:00", color: "#C8102E" });
        },
      }
    );
  };

  const handleDeleteClass = (id: number) => {
    deleteClass.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetClassesQueryKey() }),
    });
  };

  const getClassForSlot = (day: string, time: string, cls: ClassItem) => {
    const days = cls.days.split(",");
    if (!days.includes(day)) return false;
    return cls.startTime === time;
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
                        onClick={() => toggleDay(full!)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${form.days.includes(full!) ? "bg-primary text-white border-primary" : "bg-white text-muted-foreground border-border"}`}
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
                <div className="text-xs text-muted-foreground text-right pr-2 pt-1">{fmt12h(time)}</div>
                {WEEK_DAYS.map(day => {
                  const cls = classes?.find(c => getClassForSlot(day, time, c));
                  return (
                    <div key={day} className="relative bg-muted/20 rounded-md min-h-[52px]">
                      {cls && (
                        <div
                          className="absolute inset-0.5 rounded-md flex flex-col justify-center px-2 text-white overflow-hidden"
                          style={{ backgroundColor: cls.color }}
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
                  <p className="text-xs text-muted-foreground">{cls.days.replace(/,/g, ", ")} · {fmt12h(cls.startTime)}–{fmt12h(cls.endTime)} · {cls.room}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteClass(cls.id)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Study Tracker Tab — unchanged ──────────────────────────────────── */
function StudyTrackerTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: sessions, isLoading: sessionsLoading } = useGetStudySessions();
  const { data: stats, isLoading: statsLoading } = useGetAcademicStats();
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
    createSession.mutate({ data: { subject, durationMinutes, focusRating } }, {
      onSuccess: () => {
        toast({ title: "Study session saved!" });
        queryClient.invalidateQueries({ queryKey: getGetStudySessionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAcademicStatsQueryKey() });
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

/* ─── Page wrapper ───────────────────────────────────────────────────── */
export default function Academic() {
  const [tab, setTab] = useState<Tab>("overview");

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview",       icon: "📊" },
    { id: "classes",  label: "Classes",         icon: "📅" },
    { id: "study",    label: "Study Tracker",   icon: "⏱" },
  ];

  return (
    <div className="max-w-4xl mx-auto" style={{ minHeight: "100vh" }}>
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
          <BookOpen className="h-8 w-8" />
          Academic & Intellectual Wellness
        </h1>
        <p className="text-muted-foreground mt-1">Grow your mind, manage your studies, and track your progress.</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-2 mb-5 bg-muted/50 p-1 rounded-xl">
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

      {/* Tab content on light gray bg */}
      <div style={{ background: "#f5f5f5", borderRadius: 16, padding: "4px 0" }}>
        {tab === "overview" && <OverviewTab />}
        {tab === "classes"  && <div className="p-1"><ClassesTab /></div>}
        {tab === "study"    && <div className="p-1"><StudyTrackerTab /></div>}
      </div>
    </div>
  );
}
