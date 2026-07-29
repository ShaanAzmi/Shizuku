import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import { TrendingUp, Target, Clock, BarChart3 } from 'lucide-react';
import api from '../lib/api';
import type { GoalOverview } from '../types';
import { format } from 'date-fns';

const COLORS = ['#d946ef','#a855f7','#c084fc','#6366f1','#06b6d4','#10b981'];

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { color?: string; name?: string; value?: number }[]; label?: string }) => {
  if (!active || !payload) return null;
  return (
    <div className="card p-2.5 text-xs border border-shizuku-border shadow-card-hover">
      <p className="text-shizuku-ink-mid mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.value?.toFixed(0)}
        </p>
      ))}
    </div>
  );
};

const StatsPage: React.FC = () => {
  const [overview, setOverview] = useState<GoalOverview[]>([]);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [goalDetail, setGoalDetail] = useState<{
    reports: { date: string; plannedMinutes: number; actualMinutes: number; completionRate: number }[];
    snapshots: { weekStart: string; consistencyScore: number; adaptedTarget: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadOverview(); }, []);
  useEffect(() => { if (selectedGoalId) loadGoalDetail(selectedGoalId); }, [selectedGoalId]);

  const loadOverview = async () => {
    try {
      const res = await api.get('/stats/overview');
      setOverview(res.data.overview);
      if (res.data.overview.length > 0) setSelectedGoalId(res.data.overview[0].goal.id);
    } finally { setLoading(false); }
  };

  const loadGoalDetail = async (id: string) => {
    const res = await api.get(`/stats/goal/${id}`);
    setGoalDetail(res.data);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-shizuku-border border-t-shizuku-pink rounded-full animate-spin" />
    </div>
  );

  if (overview.length === 0) return (
    <div className="p-6 lg:p-8">
      <div className="card p-12 text-center">
        <BarChart3 className="w-10 h-10 text-shizuku-border-strong mx-auto mb-3" />
        <h3 className="text-shizuku-ink font-bold mb-1">No stats yet</h3>
        <p className="text-shizuku-ink-mid text-sm">Create goals and log some days to see statistics.</p>
      </div>
    </div>
  );

  const pieData = overview.map((o, i) => ({ name: o.goal.name, value: o.avgActualMinutes, color: COLORS[i % COLORS.length] })).filter(d => d.value > 0);

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-shizuku-ink">Statistics</h1>
        <p className="text-shizuku-ink-mid text-sm mt-0.5">Data the engine uses to adapt your targets.</p>
      </div>

      {/* Goal selector */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {overview.map((item, i) => (
          <motion.button key={item.goal.id}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            onClick={() => setSelectedGoalId(item.goal.id)}
            className={`card p-4 text-left transition-all duration-200 cursor-pointer
              ${selectedGoalId === item.goal.id ? 'border-shizuku-border-strong bg-shizuku-pink-soft' : 'hover:border-shizuku-border-strong'}`}
          >
            <div className="flex items-center justify-between mb-2">
              <Target className="w-3.5 h-3.5 text-shizuku-pink" />
              <span className={`badge text-xs ${item.consistencyScore >= 80 ? 'badge-green' : item.consistencyScore >= 60 ? 'badge-amber' : 'badge-pink'}`}>
                {item.consistencyScore.toFixed(0)}%
              </span>
            </div>
            <p className="text-shizuku-ink font-semibold text-sm truncate">{item.goal.name}</p>
            <p className="text-shizuku-ink-light text-xs mt-1">{item.avgActualMinutes}m avg · target {item.adaptedTarget}m</p>
            <div className="w-full h-1 bg-shizuku-border rounded-full mt-2.5 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${item.consistencyScore}%`, background: 'linear-gradient(90deg,#d946ef,#a855f7)' }} />
            </div>
          </motion.button>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        {goalDetail && goalDetail.snapshots.length > 0 && (
          <div className="card p-5">
            <p className="text-shizuku-ink font-semibold text-sm mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-shizuku-pink" /> Consistency — Weekly
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={goalDetail.snapshots.map(s => ({ week: format(new Date(s.weekStart),'MMM d'), 'Score': s.consistencyScore }))}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#d946ef" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#d946ef" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0e7ff" />
                <XAxis dataKey="week" tick={{ fill: '#a895b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#a895b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="Score" stroke="#d946ef" fill="url(#areaGrad)" strokeWidth={2} dot={{ fill: '#d946ef', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {goalDetail && goalDetail.reports.length > 0 && (
          <div className="card p-5">
            <p className="text-shizuku-ink font-semibold text-sm mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-shizuku-pink" /> Planned vs Actual
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={goalDetail.reports.slice(-14).map(r => ({ date: format(new Date(r.date),'MMM d'), Planned: r.plannedMinutes, Actual: r.actualMinutes }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0e7ff" />
                <XAxis dataKey="date" tick={{ fill: '#a895b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#a895b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="Planned" stroke="#ede9fe" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                <Line type="monotone" dataKey="Actual" stroke="#d946ef" strokeWidth={2} dot={{ fill: '#d946ef', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Donut */}
      {pieData.length > 0 && (
        <div className="card p-5">
          <p className="text-shizuku-ink font-semibold text-sm mb-4">Time Distribution (Daily Avg)</p>
          <div className="flex items-center gap-8">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={v => [`${Number(v)} min`, '']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="text-shizuku-ink-mid text-sm flex-1">{d.name}</span>
                  <span className="text-shizuku-ink font-semibold text-sm">{d.value} min</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="space-y-2">
        <h2 className="text-shizuku-ink font-bold text-sm">Behavioral Insights</h2>
        {overview.map((item, i) => (
          <motion.div key={item.goal.id}
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
            className="card p-4 flex items-start gap-3"
          >
            <div className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: COLORS[i % COLORS.length] }} />
            <div>
              <p className="text-shizuku-ink font-semibold text-sm">{item.goal.name}</p>
              <p className="text-shizuku-ink-mid text-sm mt-0.5">{item.insight}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default StatsPage;
