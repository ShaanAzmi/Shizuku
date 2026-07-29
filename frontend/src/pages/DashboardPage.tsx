import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target, Play, Pause, Square, Clock, Plus, X, Check,
  TrendingUp, Zap, ChevronDown, ChevronUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import type { Goal, DailyReport, FocusSession } from '../types';
import toast from 'react-hot-toast';

/* ─── Helpers ─── */
const formatTimer = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
    : `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
};

const today = () => new Date().toISOString().split('T')[0];

interface GoalWithReport {
  goal: Goal;
  todayReport: DailyReport | null;
  activeSession: FocusSession | null;
}

/* ─── Log Chunk Modal ─── */
const LogChunkModal: React.FC<{
  goal: Goal;
  existing: number; // already logged today
  onSave: (minutes: number, note: string) => Promise<void>;
  onClose: () => void;
}> = ({ goal, existing, onSave, onClose }) => {
  const [minutes, setMinutes] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const presets = [15, 30, 45, 60, 90, 120].filter(p => p <= goal.targetMinutes * 1.5);

  const handleSave = async () => {
    const m = parseInt(minutes);
    if (!m || m <= 0) { toast.error('Enter a valid number of minutes'); return; }
    setSaving(true);
    try { await onSave(m, note); }
    finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
        className="card p-6 w-full max-w-sm"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-shizuku-ink font-bold">Log Time</h2>
            <p className="text-shizuku-ink-mid text-sm mt-0.5">{goal.name}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-shizuku-bg text-shizuku-ink-light hover:text-shizuku-ink-mid">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Already logged today */}
        {existing > 0 && (
          <div className="bg-shizuku-pink-soft rounded-xl p-3 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-shizuku-pink shrink-0" />
            <p className="text-shizuku-pink text-sm font-medium">
              Already logged today: <strong>{existing} min</strong>
              <span className="text-shizuku-ink-mid font-normal"> · target {goal.targetMinutes} min</span>
            </p>
          </div>
        )}

        {/* Quick presets */}
        <div className="mb-4">
          <p className="text-shizuku-ink-light text-xs font-semibold uppercase tracking-wide mb-2">Quick add</p>
          <div className="flex flex-wrap gap-2">
            {presets.map(p => (
              <button key={p} onClick={() => setMinutes(p.toString())}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
                  minutes === p.toString()
                    ? 'border-shizuku-pink bg-shizuku-pink-soft text-shizuku-pink'
                    : 'border-shizuku-border text-shizuku-ink-mid hover:border-shizuku-border-strong hover:text-shizuku-ink'
                }`}>
                {p}m
              </button>
            ))}
          </div>
        </div>

        {/* Custom input */}
        <div className="mb-4">
          <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Or enter exact minutes</label>
          <div className="flex items-center gap-2">
            <input
              type="number" min={1} max={1440}
              placeholder="e.g. 47"
              value={minutes} onChange={e => setMinutes(e.target.value)}
              className="input-field flex-1 text-center text-lg font-bold"
              autoFocus
            />
            <span className="text-shizuku-ink-mid font-medium shrink-0">min</span>
          </div>
          {minutes && parseInt(minutes) > 0 && (
            <p className="text-shizuku-ink-light text-xs text-center mt-1.5">
              Total today: <span className="text-shizuku-pink font-semibold">{existing + parseInt(minutes)} min</span>
              {' '}/ {goal.targetMinutes} min target
            </p>
          )}
        </div>

        {/* Note (optional) */}
        <div className="mb-5">
          <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Note <span className="text-shizuku-ink-light font-normal">(optional)</span></label>
          <input type="text" placeholder="What did you work on?"
            value={note} onChange={e => setNote(e.target.value)}
            className="input-field text-sm"
            onKeyDown={e => e.key === 'Enter' && handleSave()}
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center text-sm">Cancel</button>
          <button onClick={handleSave} disabled={!minutes || parseInt(minutes) <= 0 || saving}
            className="btn-primary flex-1 justify-center text-sm disabled:opacity-50">
            {saving
              ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><Check className="w-4 h-4" /> Save</>
            }
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ─── Goal Card ─── */
const GoalCard: React.FC<{
  data: GoalWithReport;
  timerMs: number;
  onLogChunk: () => void;
  onStartSession: () => void;
  onPauseSession: () => void;
  onResumeSession: () => void;
  onStopSession: () => void;
}> = ({ data, timerMs, onLogChunk, onStartSession, onPauseSession, onResumeSession, onStopSession }) => {
  const { goal, todayReport, activeSession } = data;
  const logged = todayReport?.actualMinutes ?? 0;
  const pct = Math.min(Math.round((logged / goal.targetMinutes) * 100), 100);
  const isRunning = activeSession?.status === 'RUNNING';
  const [showTimer, setShowTimer] = useState(false);

  return (
    <div className="card p-5 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-shizuku-ink font-bold truncate">{goal.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            {/* Importance dots */}
            <div className="flex gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 rounded-full"
                  style={{ background: i < goal.importance ? '#d946ef' : '#ede9fe' }} />
              ))}
            </div>
            <span className="text-shizuku-ink-light text-xs">{goal.importance}/10</span>
          </div>
        </div>

        {/* Today's progress number */}
        <div className="text-right shrink-0">
          <p className="text-shizuku-pink font-display font-bold text-lg leading-none">
            {logged}<span className="text-shizuku-ink-light text-xs font-normal">/{goal.targetMinutes}</span>
          </p>
          <p className="text-shizuku-ink-light text-xs">min today</p>
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div className="w-full h-2 bg-shizuku-border rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.4 }}
            className="h-full rounded-full"
            style={{ background: pct >= 100 ? '#22c55e' : 'linear-gradient(90deg, #d946ef, #a855f7)' }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-shizuku-ink-light text-xs">{pct}% of daily target</span>
          {pct >= 100 && <span className="text-green-600 text-xs font-semibold">✓ Done!</span>}
        </div>
      </div>

      {/* Active timer display */}
      <AnimatePresence>
        {activeSession && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="bg-shizuku-pink-soft rounded-xl p-3 flex items-center gap-3"
          >
            <div className={`w-2 h-2 rounded-full shrink-0 ${isRunning ? 'bg-shizuku-pink animate-pulse' : 'bg-amber-400'}`} />
            <p className="text-shizuku-ink font-display font-bold text-xl timer-display flex-1">
              {formatTimer(timerMs)}
            </p>
            <div className="flex gap-1">
              {isRunning
                ? <button onClick={onPauseSession} className="p-1.5 rounded-lg bg-white/60 hover:bg-white text-shizuku-ink-mid transition-colors"><Pause className="w-3.5 h-3.5" /></button>
                : <button onClick={onResumeSession} className="p-1.5 rounded-lg bg-white/60 hover:bg-white text-shizuku-ink-mid transition-colors"><Play className="w-3.5 h-3.5" /></button>
              }
              <button onClick={onStopSession} className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 transition-colors">
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action buttons */}
      <div className="flex gap-2 mt-auto">
        {/* Primary: Log time */}
        <button onClick={onLogChunk}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-semibold text-sm transition-all"
          style={{ background: 'linear-gradient(135deg, #d946ef, #a855f7)', color: '#fff' }}
        >
          <Plus className="w-3.5 h-3.5" /> Log Time
        </button>

        {/* Secondary: timer toggle */}
        {!activeSession && (
          <button onClick={() => { setShowTimer(v => !v); }}
            className="px-3 py-2 rounded-xl border border-shizuku-border hover:border-shizuku-border-strong text-shizuku-ink-mid hover:text-shizuku-ink text-xs font-medium flex items-center gap-1 transition-all"
          >
            <Clock className="w-3.5 h-3.5" />
            Timer
            {showTimer ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}
      </div>

      {/* Timer start (expanded) */}
      <AnimatePresence>
        {showTimer && !activeSession && (
          <motion.button
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            onClick={() => { onStartSession(); setShowTimer(false); }}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-shizuku-border-strong text-shizuku-pink text-sm font-semibold hover:bg-shizuku-pink-soft transition-all"
          >
            <Play className="w-3.5 h-3.5" /> Start focus timer
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ─── Dashboard Page ─── */
const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<GoalWithReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [logTarget, setLogTarget] = useState<Goal | null>(null);
  const [timers, setTimers] = useState<Record<string, number>>({});

  /* Live timer tick */
  useEffect(() => {
    const interval = setInterval(() => {
      setTimers(prev => {
        const next = { ...prev };
        items.forEach(({ activeSession }) => {
          if (activeSession?.status === 'RUNNING') {
            next[activeSession.id] = Date.now() - new Date(activeSession.startedAt).getTime() - activeSession.pausedMs;
          }
        });
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [items]);

  const loadAll = useCallback(async () => {
    try {
      const todayStr = today();
      const [goalsRes, reportsRes, sessionsRes] = await Promise.all([
        api.get('/goals'),
        api.get(`/reports?date=${todayStr}`),
        api.get('/sessions/active'),
      ]);

      const goals: Goal[] = goalsRes.data.goals;
      const reports: DailyReport[] = reportsRes.data.reports;
      const sessions: FocusSession[] = sessionsRes.data.sessions;

      const merged: GoalWithReport[] = goals.map(goal => ({
        goal,
        todayReport: reports.find(r => r.goalId === goal.id) ?? null,
        activeSession: sessions.find(s => s.goalId === goal.id) ?? null,
      }));

      setItems(merged);
    } catch { /* no data */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  /* Log a chunk manually */
  const handleLogChunk = async (goalId: string, minutes: number, note: string) => {
    await api.post('/reports/chunk', { goalId, minutes, note: note || undefined });
    toast.success(`${minutes} min logged! 🎯`);
    setLogTarget(null);
    loadAll();
  };

  /* Session controls */
  const startSession = async (goalId: string) => {
    await api.post('/sessions/start', { goalId });
    toast.success('Focus timer started!');
    loadAll();
  };

  const pauseSession = async (sessionId: string) => {
    await api.post('/sessions/pause', { sessionId });
    loadAll();
  };

  const resumeSession = async (sessionId: string) => {
    await api.post('/sessions/resume', { sessionId });
    loadAll();
  };

  const stopSession = async (sessionId: string) => {
    const ms = timers[sessionId] || 0;
    const minutes = Math.round(ms / 60000);
    const res = await api.post('/sessions/stop', { sessionId, durationMs: ms });
    toast.success(minutes > 0 ? `${res.data.minutesLogged} min logged from timer 🌸` : 'Timer stopped');
    loadAll();
  };

  /* Summary stats */
  const totalLogged = items.reduce((s, { todayReport }) => s + (todayReport?.actualMinutes ?? 0), 0);
  const totalTarget = items.reduce((s, { goal }) => s + goal.targetMinutes, 0);
  const goalsHit = items.filter(({ todayReport, goal }) =>
    todayReport && todayReport.actualMinutes >= goal.targetMinutes
  ).length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-shizuku-border border-t-shizuku-pink rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-6">
      {/* Log chunk modal */}
      <AnimatePresence>
        {logTarget && (
          <LogChunkModal
            goal={logTarget}
            existing={items.find(i => i.goal.id === logTarget.id)?.todayReport?.actualMinutes ?? 0}
            onSave={(m, n) => handleLogChunk(logTarget.id, m, n)}
            onClose={() => setLogTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-shizuku-ink-mid text-sm">{greeting} 🌸</p>
        <h1 className="text-2xl font-display font-bold text-shizuku-ink mt-0.5">{user?.name}</h1>
        <p className="text-shizuku-ink-light text-sm">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </motion.div>

      {/* Today's summary bar */}
      {items.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { label: 'Logged Today', value: `${totalLogged} min`, icon: Clock, color: 'text-shizuku-pink' },
            { label: 'Goals Hit', value: `${goalsHit} / ${items.length}`, icon: Zap, color: 'text-green-600' },
            { label: 'Target', value: `${totalTarget} min`, icon: TrendingUp, color: 'text-shizuku-ink-mid' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-4 text-center">
              <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
              <p className={`font-display font-bold text-base ${color}`}>{value}</p>
              <p className="text-shizuku-ink-light text-xs mt-0.5">{label}</p>
            </div>
          ))}
        </motion.div>
      )}

      {/* No goals yet */}
      {items.length === 0 ? (
        <div className="card p-12 text-center">
          <Target className="w-10 h-10 text-shizuku-border mx-auto mb-3" style={{ color: '#d8b4fe' }} />
          <h3 className="text-shizuku-ink font-bold mb-1">No goals yet</h3>
          <p className="text-shizuku-ink-mid text-sm mb-5">Create your first goal to start tracking.</p>
          <a href="/dashboard/goals" className="btn-primary inline-flex">Create Your First Goal</a>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-shizuku-ink font-bold text-sm">Today's Goals</h2>
            <p className="text-shizuku-ink-light text-xs">Click <strong className="text-shizuku-pink">Log Time</strong> after completing a chunk</p>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence>
              {items.map((data, i) => (
                <motion.div key={data.goal.id}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <GoalCard
                    data={data}
                    timerMs={data.activeSession ? (timers[data.activeSession.id] ?? 0) : 0}
                    onLogChunk={() => setLogTarget(data.goal)}
                    onStartSession={() => startSession(data.goal.id)}
                    onPauseSession={() => data.activeSession && pauseSession(data.activeSession.id)}
                    onResumeSession={() => data.activeSession && resumeSession(data.activeSession.id)}
                    onStopSession={() => data.activeSession && stopSession(data.activeSession.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* End of day reminder */}
          <div className="card p-4 flex items-center gap-3 bg-shizuku-pink-soft border-shizuku-border-strong">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'linear-gradient(135deg, #d946ef, #a855f7)' }}>
              <Target className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-shizuku-ink font-semibold text-sm">End of day? Review all goals</p>
              <p className="text-shizuku-ink-mid text-xs">See your full daily summary and add final notes</p>
            </div>
            <a href="/dashboard/review" className="btn-secondary text-xs py-2 shrink-0">Open Review</a>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
