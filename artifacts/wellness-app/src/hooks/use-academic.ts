import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getToken } from "@/lib/auth";

function authHeaders() {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: { ...authHeaders(), ...(options?.headers ?? {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error?: string };
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── TYPES ───────────────────────────────────────────────────────────────────

export interface Deadline {
  id: number;
  userId: number;
  assignmentName: string;
  courseCode: string;
  dueDate: string;
  createdAt: string;
}

export interface ClassItem {
  id: number;
  userId: number;
  courseName: string;
  courseCode: string;
  room: string;
  days: string;
  startTime: string;
  endTime: string;
  color: string;
}

export interface StudySession {
  id: number;
  userId: number;
  subject: string;
  sessionType: string;
  durationMinutes: number;
  focusRating: number;
  createdAt: string;
}

export interface AcademicStats {
  totalMinutes: number;
  sessionCount: number;
  avgFocus: number;
}

// ─── DEADLINES ───────────────────────────────────────────────────────────────

export const DEADLINES_KEY = ["academic", "deadlines"] as const;

export function useDeadlines() {
  return useQuery<Deadline[]>({
    queryKey: DEADLINES_KEY,
    queryFn: () => apiFetch("/api/academic/deadlines"),
  });
}

export function useCreateDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { assignmentName: string; courseCode: string; dueDate: string }) =>
      apiFetch<Deadline>("/api/academic/deadlines", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: DEADLINES_KEY }),
  });
}

export function useDeleteDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ deleted: boolean }>(`/api/academic/deadlines/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: DEADLINES_KEY }),
  });
}

// ─── CLASSES ─────────────────────────────────────────────────────────────────

export const CLASSES_KEY = ["academic", "classes"] as const;

export function useClasses() {
  return useQuery<ClassItem[]>({
    queryKey: CLASSES_KEY,
    queryFn: () => apiFetch("/api/academic/classes"),
  });
}

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<ClassItem, "id" | "userId">) =>
      apiFetch<ClassItem>("/api/academic/classes", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}

export function useUpdateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<ClassItem> & { id: number }) =>
      apiFetch<ClassItem>(`/api/academic/classes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}

export function useDeleteClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ deleted: boolean }>(`/api/academic/classes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLASSES_KEY }),
  });
}

// ─── STUDY SESSIONS ──────────────────────────────────────────────────────────

export const SESSIONS_KEY = ["academic", "study-sessions"] as const;
export const STATS_KEY = ["academic", "stats"] as const;

export function useStudySessions() {
  return useQuery<StudySession[]>({
    queryKey: SESSIONS_KEY,
    queryFn: () => apiFetch("/api/academic/study-sessions"),
  });
}

export function useAcademicStats() {
  return useQuery<AcademicStats>({
    queryKey: STATS_KEY,
    queryFn: () => apiFetch("/api/academic/stats"),
  });
}

export function useCreateStudySession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { subject: string; sessionType?: string; durationMinutes: number; focusRating: number }) =>
      apiFetch<StudySession>("/api/academic/study-sessions", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SESSIONS_KEY });
      qc.invalidateQueries({ queryKey: STATS_KEY });
    },
  });
}
