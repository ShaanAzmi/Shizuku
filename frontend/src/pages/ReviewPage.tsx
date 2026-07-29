import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../lib/api';
import type { Goal, DailyReport } from '../types';
import toast from 'react-hot-toast';

interface ReportEntry {
  goalId: string;
  goal: Goal;
  existingReport?: DailyReport;
  actualMinutes: number;
  notes: string;
}

const ReviewPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [entries, setEntries] = useState<ReportEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, [selectedDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [goalsRes, reportsRes] = await Promise.all([
        api.get('/goals'),
        api.get(`/reports?date=${selectedDate}`),
      ]);
      const goalList: Goal[] = goalsRes.data.goals;
      const reports: DailyReport[] = reportsRes.data.reports;

      setGoals(goalList);
      setEntries(goalList.map(g => {
        const existing = reports.find(r => r.goalId === g.id);
        return { goalId: g.id, goal: g, existingReport: existing, actualMinutes: existing?.actualMinutes ?? 0, notes: existing?.notes ?? '' };
      }));
    } finally { setLoading(false); }
  };

  const updateEntry = (idx: number, field: 'actualMinutes' | 'notes', value: number | string) =>
    setEntries(prev => prev.map((e, i) => i === idx ? { ...e, [field]: value } : e));

  const saveAll = async () => {
    setSaving(true);
    try {
      await Promise.all(entries.map(entry =>
        api.post('/reports', { goalId: entry.goalId, date: selectedDate, plannedMinutes: entry.goal.targetMinutes, actualMinutes: entry.actualMinutes, notes: entry.notes || undefined })
      ));
      toast.success('Daily review saved! 🌸');
      loadData();
    } catch { toast.error('Failed to save'); } finally { setSaving(false); }
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];
  const totalActual = entries.reduce((s, e) => s + e.actualMinutes, 0);
  const totalPlanned = entries.reduce((s, e) => s + e.goal.targetMinutes, 0);
  const avgCompletion = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-shizuku-border border-t-shizuku-pink rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-display font-bold text-shizuku-ink">Daily Review</h1>
        <p className="text-shizuku-ink-mid text-sm mt-0.5">Report what you actually did. Honesty is the only requirement.</p>
      </div>

      {/* Date picker */}
      <div className="card p-4 flex items-center gap-3">
        <Calendar className="w-5 h-5 text-shizuku-pink shrink-0" />
        <div className="flex-1">
          <label className="text-shizuku-ink-light text-xs font-semibold uppercase tracking-wide block mb-0.5">Review Date</label>
          <input type="date" value={selectedDate} max={new Date().toISOString().split('T')[0]}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-transparent text-shizuku-ink font-semibold text-sm outline-none cursor-pointer" />
        </div>
        {isToday && <span className="badge-pink">Today</span>}
      </div>

      {/* Day summary bar */}
      {entries.some(e => e.actualMinutes > 0) && (
        <div className="card p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-shizuku-ink font-semibold text-sm">Day Summary</span>
            <span className={`font-bold text-sm ${avgCompletion >= 80 ? 'text-green-600' : avgCompletion >= 50 ? 'text-amber-500' : 'text-shizuku-pink'}`}>
              {avgCompletion}% overall
            </span>
          </div>
          <div className="w-full h-2 bg-shizuku-border rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${Math.min(avgCompletion, 100)}%` }}
              transition={{ duration: 0.6 }}
              className="h-full rounded-full"
              style={{ background: avgCompletion >= 80 ? '#22c55e' : 'linear-gradient(90deg, #d946ef, #a855f7)' }}
            />
          </div>
          <p className="text-shizuku-ink-light text-xs mt-1.5">{totalActual} min actual / {totalPlanned} min planned</p>
        </div>
      )}

      {/* Goal entries */}
      {goals.length === 0 ? (
        <div className="card p-8 text-center">
          <ClipboardList className="w-8 h-8 text-shizuku-border-strong mx-auto mb-2" />
          <p className="text-shizuku-ink-mid text-sm">No goals to review. Create goals first.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry, idx) => {
            const pct = entry.goal.targetMinutes > 0 ? Math.round((entry.actualMinutes / entry.goal.targetMinutes) * 100) : 0;
            const isGood = pct >= 80;
            return (
              <motion.div key={entry.goalId}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="card p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-shizuku-ink font-bold text-sm">{entry.goal.name}</h3>
                    <p className="text-shizuku-ink-light text-xs">Target: {entry.goal.targetMinutes} min</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.actualMinutes > 0 && (isGood
                      ? <CheckCircle2 className="w-4 h-4 text-green-500" />
                      : <AlertTriangle className="w-4 h-4 text-amber-400" />
                    )}
                    <span className={`badge text-xs ${isGood ? 'badge-green' : 'badge-pink'}`}>{pct}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-3">
                  <div>
                    <label className="text-shizuku-ink-light text-xs block mb-1">Actual time spent</label>
                    <div className="flex items-center gap-2">
                      <input type="number" min={0} max={1440} value={entry.actualMinutes}
                        onChange={e => updateEntry(idx, 'actualMinutes', Number(e.target.value))}
                        className="input-field w-24 text-center font-bold" />
                      <span className="text-shizuku-ink-mid text-sm">min</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 pt-5">
                    <button onClick={() => updateEntry(idx, 'actualMinutes', entry.goal.targetMinutes)}
                      className="text-xs text-shizuku-pink hover:underline font-medium">Full ({entry.goal.targetMinutes}m)</button>
                    <button onClick={() => updateEntry(idx, 'actualMinutes', Math.round(entry.goal.targetMinutes * 0.5))}
                      className="text-xs text-shizuku-ink-mid hover:text-shizuku-ink">Half</button>
                    <button onClick={() => updateEntry(idx, 'actualMinutes', 0)}
                      className="text-xs text-shizuku-ink-light hover:text-shizuku-ink-mid">None</button>
                  </div>
                </div>

                {/* Progress */}
                <div className="w-full h-1.5 bg-shizuku-border rounded-full overflow-hidden mb-3">
                  <motion.div animate={{ width: `${Math.min(pct, 100)}%` }} transition={{ duration: 0.35 }}
                    className="h-full rounded-full"
                    style={{ background: isGood ? '#22c55e' : 'linear-gradient(90deg, #d946ef, #a855f7)' }} />
                </div>

                <input type="text" placeholder="Optional note..."
                  value={entry.notes} onChange={e => updateEntry(idx, 'notes', e.target.value)}
                  className="input-field text-xs py-2" />
              </motion.div>
            );
          })}
        </div>
      )}

      {goals.length > 0 && (
        <button onClick={saveAll} disabled={saving}
          className="btn-primary w-full justify-center py-3 text-sm disabled:opacity-50">
          {saving
            ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            : <><CheckCircle2 className="w-4 h-4" /> Save Today's Review</>
          }
        </button>
      )}
    </div>
  );
};

export default ReviewPage;
