export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  importance: number;
  targetMinutes: number;
  isActive: boolean;
  createdAt: string;
}

export interface DailyReport {
  id: string;
  goalId: string;
  date: string;
  plannedMinutes: number;
  actualMinutes: number;
  completionRate: number;
  notes?: string;
  goal?: { name: string; importance: number; targetMinutes: number };
}

export interface FocusSession {
  id: string;
  goalId: string;
  startedAt: string;
  endedAt?: string;
  pausedMs: number;
  status: 'RUNNING' | 'PAUSED' | 'STOPPED';
  durationMs?: number;
  goal?: { name: string };
}

export interface ConsistencySnapshot {
  weekStart: string;
  consistencyScore: number;
  sustainableCapacity: number;
  adaptedTarget: number;
}

export interface GoalOverview {
  goal: Goal;
  consistencyScore: number;
  sustainableCapacity: number;
  adaptedTarget: number;
  completionRate: number;
  avgActualMinutes: number;
  recentReports: Pick<DailyReport, 'date' | 'actualMinutes' | 'completionRate'>[];
  insight: string;
}

export interface CalendarDay {
  date: string;
  avgCompletion: number;
  totalMinutes: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
