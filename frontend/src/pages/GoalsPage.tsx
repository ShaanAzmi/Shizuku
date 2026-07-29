import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Target, X, Check, Flame } from 'lucide-react';
import api from '../lib/api';
import type { Goal } from '../types';
import toast from 'react-hot-toast';

const importanceLabels: Record<number, string> = {
  1:'Very Low',2:'Low',3:'Low-Mid',4:'Below Avg',5:'Average',
  6:'Above Avg',7:'High',8:'High',9:'Very High',10:'Critical',
};

const GoalForm: React.FC<{
  initial?: Partial<Goal>;
  onSave: (d: { name: string; importance: number; targetMinutes: number }) => Promise<void>;
  onCancel: () => void;
}> = ({ initial, onSave, onCancel }) => {
  const [name, setName] = useState(initial?.name || '');
  const [importance, setImportance] = useState(initial?.importance || 7);
  const [hours, setHours] = useState(Math.floor((initial?.targetMinutes || 60) / 60));
  const [minutes, setMinutes] = useState((initial?.targetMinutes || 60) % 60);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await onSave({ name, importance, targetMinutes: hours * 60 + minutes }); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Goal Name</label>
        <input type="text" placeholder="e.g., DSA Practice, Gym, Reading..."
          value={name} onChange={e => setName(e.target.value)}
          required className="input-field" autoFocus />
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-shizuku-ink text-xs font-semibold">Importance</label>
          <span className="text-shizuku-pink font-bold text-sm">{importance}/10 — {importanceLabels[importance]}</span>
        </div>
        <input type="range" min={1} max={10} value={importance}
          onChange={e => setImportance(Number(e.target.value))}
          className="w-full accent-shizuku-pink cursor-pointer" />
        <div className="flex justify-between text-shizuku-ink-light text-xs mt-1">
          <span>Low</span><span>Critical</span>
        </div>
      </div>

      <div>
        <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Daily Target Time</label>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <input type="number" min={0} max={23} value={hours}
              onChange={e => setHours(Number(e.target.value))}
              className="input-field text-center text-lg font-bold" />
            <p className="text-shizuku-ink-light text-xs text-center mt-1">Hours</p>
          </div>
          <span className="text-shizuku-ink-mid text-2xl font-bold pb-5">:</span>
          <div className="flex-1">
            <input type="number" min={0} max={59} step={5} value={minutes}
              onChange={e => setMinutes(Number(e.target.value))}
              className="input-field text-center text-lg font-bold" />
            <p className="text-shizuku-ink-light text-xs text-center mt-1">Minutes</p>
          </div>
        </div>
        <p className="text-center text-shizuku-ink-mid text-xs mt-2">
          = <span className="text-shizuku-pink font-semibold">{hours * 60 + minutes} minutes</span> per day
        </p>
      </div>

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1 justify-center">
          <X className="w-4 h-4" /> Cancel
        </button>
        <button type="submit" disabled={saving || !name.trim() || (hours === 0 && minutes === 0)}
          className="btn-primary flex-1 justify-center disabled:opacity-50">
          {saving ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  : <Check className="w-4 h-4" />}
          {initial ? 'Update' : 'Create'} Goal
        </button>
      </div>
    </form>
  );
};

const GoalsPage: React.FC = () => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);

  useEffect(() => { loadGoals(); }, []);

  const loadGoals = async () => {
    try { const r = await api.get('/goals'); setGoals(r.data.goals); }
    finally { setLoading(false); }
  };

  const createGoal = async (data: { name: string; importance: number; targetMinutes: number }) => {
    await api.post('/goals', data);
    toast.success('Goal created! 🎯');
    setShowForm(false);
    loadGoals();
  };

  const updateGoal = async (data: { name: string; importance: number; targetMinutes: number }) => {
    if (!editGoal) return;
    await api.put(`/goals/${editGoal.id}`, data);
    toast.success('Goal updated!');
    setEditGoal(null);
    loadGoals();
  };

  const deleteGoal = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    await api.delete(`/goals/${id}`);
    toast.success('Goal removed');
    loadGoals();
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-shizuku-border border-t-shizuku-pink rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-shizuku-ink">Your Goals</h1>
          <p className="text-shizuku-ink-mid text-sm mt-0.5">3 inputs. No complicated setup.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {(showForm || editGoal) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
              className="card p-6 w-full max-w-sm">
              <h2 className="text-shizuku-ink font-bold text-base mb-5">
                {editGoal ? `Edit: ${editGoal.name}` : 'Create New Goal'}
              </h2>
              <GoalForm
                initial={editGoal || undefined}
                onSave={editGoal ? updateGoal : createGoal}
                onCancel={() => { setShowForm(false); setEditGoal(null); }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      {goals.length === 0 ? (
        <div className="card p-12 text-center">
          <Target className="w-10 h-10 text-shizuku-border-strong mx-auto mb-3" />
          <h3 className="text-shizuku-ink font-bold mb-1">No goals yet</h3>
          <p className="text-shizuku-ink-mid text-sm mb-5">Just 3 fields — that's all.</p>
          <button onClick={() => setShowForm(true)} className="btn-primary inline-flex">
            <Plus className="w-4 h-4" /> Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <AnimatePresence>
            {goals.map((goal, i) => (
              <motion.div key={goal.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.05 }}
                className="card-hover p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-shizuku-ink font-bold">{goal.name}</h3>
                    <p className="text-shizuku-ink-light text-xs mt-0.5">
                      Target: <span className="text-shizuku-pink font-semibold">{goal.targetMinutes} min/day</span>
                    </p>
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button onClick={() => setEditGoal(goal)}
                      className="p-1.5 rounded-lg hover:bg-shizuku-pink-soft text-shizuku-ink-light hover:text-shizuku-pink transition-all">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteGoal(goal.id, goal.name)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-shizuku-ink-light hover:text-red-400 transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-shizuku-ink-light text-xs">Importance</span>
                    <div className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-shizuku-pink" />
                      <span className="text-shizuku-pink font-bold text-xs">{goal.importance}/10</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-shizuku-border rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${goal.importance * 10}%` }}
                      transition={{ delay: i * 0.05 + 0.2, duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ background: 'linear-gradient(90deg, #a855f7, #d946ef)' }}
                    />
                  </div>
                </div>

                <p className="text-shizuku-ink-light text-xs">
                  Created {new Date(goal.createdAt).toLocaleDateString()}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default GoalsPage;
