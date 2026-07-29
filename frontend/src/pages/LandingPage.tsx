import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Target, TrendingUp, Heart, CheckCircle, Clock, BarChart2, Inbox } from 'lucide-react';
import LottiePlayer from '../components/LottiePlayer';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import type { GoalOverview, DailyReport } from '../types';
import { format } from 'date-fns';

const quotes = [
  "The goal isn't to work harder. It's to keep showing up tomorrow.",
  "Small actions, done consistently, create extraordinary results.",
  "Consistency isn't about perfection. It's about showing up.",
  "Progress compounds. Every day you show up counts.",
  "Sustainable growth beats unsustainable hustle — every time.",
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

const EmptyState: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-8 text-center">
    <Inbox className="w-8 h-8 text-shizuku-ink-light mb-2 opacity-60" />
    <p className="text-shizuku-ink-light text-sm">{label}</p>
  </div>
);

const LandingPage: React.FC = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [overview, setOverview] = useState<GoalOverview[]>([]);
  const [todayReports, setTodayReports] = useState<DailyReport[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [lottieData, setLottieData] = useState<any>(null);

  useEffect(() => {
    const t = setInterval(() => setQuoteIndex(i => (i + 1) % quotes.length), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/education.json');
        const data = await response.json();
        setLottieData(data);
      } catch (error) {
        console.error('Failed to load Lottie animation:', error);
      }
    })();
  }, []);

  useEffect(() => {
    if (!token || authLoading) return;
    const load = async () => {
      setDataLoading(true);
      try {
        // Always use UTC date string — data is stored at UTC midnight
        const today = new Date().toISOString().split('T')[0];
        const [overviewRes, reportsRes] = await Promise.all([
          api.get('/stats/overview'),
          api.get(`/reports?date=${today}`),
        ]);
        setOverview(overviewRes.data.overview ?? []);
        setTodayReports(reportsRes.data.reports ?? []);
      } catch {
        setOverview([]);
        setTodayReports([]);
      } finally {
        setDataLoading(false);
      }
    };
    load();
    // Re-fetch when tab becomes visible again (user navigated back)
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [token, authLoading]);

  const hasGoals = overview.length > 0;
  const completedToday = todayReports.filter(r => r.actualMinutes > 0); // already logged time today
  const avgConsistency = hasGoals
    ? overview.reduce((s, o) => s + o.consistencyScore, 0) / overview.length
    : null;
  const totalMinutesToday = todayReports.reduce((s, r) => s + r.actualMinutes, 0);

  // Build last-7-day chart from real recentReports across goals
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return format(d, 'yyyy-MM-dd');
  });
  const chartData = last7Days.map(dateKey => {
    let total = 0, count = 0;
    overview.forEach(o => {
      const r = o.recentReports.find(rep => rep.date.startsWith(dateKey));
      if (r) { total += r.completionRate; count++; }
    });
    return count ? Math.round(total / count) : 0;
  });
  const hasChartData = chartData.some(v => v > 0);

  // Time distribution from today's reports
  const distribution = todayReports
    .filter(r => r.actualMinutes > 0)
    .map(r => ({
      label: r.goal?.name ?? 'Goal',
      minutes: r.actualMinutes,
      pct: totalMinutesToday > 0 ? Math.round((r.actualMinutes / totalMinutesToday) * 100) : 0,
    }));
  const colors = ['#e879f9', '#a855f7', '#c084fc', '#f0abfc', '#7c3aed'];

  return (
    <div className="min-h-screen bg-page-gradient relative overflow-hidden">
      {/* Decorative orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 glass-nav">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-pink-sm"
                   style={{ background: 'linear-gradient(135deg, #e879f9, #a855f7)' }}>
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-shizuku-ink text-lg tracking-tight">Shizuku</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-ghost text-shizuku-ink-mid text-sm hidden sm:flex">
                Dashboard
              </Link>
            ) : (
              <Link to="/dashboard/chat" className="btn-ghost text-shizuku-ink-mid text-sm hidden sm:flex">
                <Heart className="w-4 h-4 text-shizuku-pink" />
                Talk to Shizuku-chan
              </Link>
            )}
            <Link to={user ? '/dashboard' : '/auth'} className="btn-primary text-sm">
              {user ? 'Open Dashboard' : 'Get Started'}
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative max-w-6xl mx-auto px-6 pt-16 pb-20">
        <div className="grid lg:grid-cols-2 gap-14 items-start">

          {/* Left */}
          <motion.div
            initial="hidden" animate="show"
            transition={{ staggerChildren: 0.1 }}
            className="space-y-7"
          >
            <motion.div variants={fadeUp} transition={{ duration: 0.5 }}>
              <span className="section-label">Consistency Optimization System</span>
            </motion.div>

            <motion.div variants={fadeUp} transition={{ duration: 0.5 }}>
              <motion.h1
                key={quoteIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="text-4xl lg:text-5xl font-display font-extrabold text-shizuku-ink leading-tight"
              >
                {quotes[quoteIndex].split(' ').slice(0, 5).join(' ')}{' '}
                <span className="text-gradient">
                  {quotes[quoteIndex].split(' ').slice(5).join(' ')}
                </span>
              </motion.h1>
            </motion.div>

            <motion.p variants={fadeUp} transition={{ duration: 0.5 }}
              className="text-shizuku-ink-mid text-lg leading-relaxed max-w-md">
              Not a productivity app. A system that learns how much you can sustainably do —
              then gradually expands your capacity without burnout.
            </motion.p>

            <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="flex gap-3 flex-wrap">
              <Link to={user ? '/dashboard' : '/auth'} className="btn-primary text-sm py-3 px-6">
                {user ? 'Go to Dashboard' : 'Get Started'} <ArrowRight className="w-4 h-4" />
              </Link>
              {user && (
                <Link to="/dashboard/review" className="btn-secondary text-sm py-3 px-6">
                  Daily Review
                </Link>
              )}
            </motion.div>

            {/* Real stats only when logged in with data */}
            {user && !dataLoading && (
              <motion.div variants={fadeUp} transition={{ duration: 0.5 }}
                className="flex gap-8 pt-2">
                {avgConsistency !== null ? (
                  <>
                    <div>
                      <p className="text-2xl font-display font-bold text-gradient">{avgConsistency.toFixed(0)}%</p>
                      <p className="text-shizuku-ink-light text-xs mt-0.5">Your Consistency</p>
                    </div>
                    <div>
                      <p className="text-2xl font-display font-bold text-gradient">{totalMinutesToday}m</p>
                      <p className="text-shizuku-ink-light text-xs mt-0.5">Logged Today</p>
                    </div>
                    <div>
                      <p className="text-2xl font-display font-bold text-gradient">{overview.length}</p>
                      <p className="text-shizuku-ink-light text-xs mt-0.5">Active Goals</p>
                    </div>
                  </>
                ) : (
                  <p className="text-shizuku-ink-light text-sm italic">No activity data yet</p>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* Right — real activity preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            className="space-y-3"
          >
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4 text-shizuku-pink" />
                <span className="font-semibold text-shizuku-ink text-sm">Today's Goals</span>
                {hasGoals && (
                  <span className="ml-auto badge-pink">{overview.length} active</span>
                )}
              </div>
              {!user ? (
                <EmptyState label="Sign in to see your goals" />
              ) : dataLoading ? (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-shizuku-border-strong border-t-shizuku-pink rounded-full animate-spin" />
                </div>
              ) : !hasGoals ? (
                <EmptyState label="None — create your first goal to get started" />
              ) : (
                <div className="space-y-3">
                  {overview.map((item, i) => {
                    const todayReport = todayReports.find(r => r.goalId === item.goal.id);
                    const progress = todayReport
                      ? Math.min(100, (todayReport.actualMinutes / item.adaptedTarget) * 100)
                      : 0;
                    return (
                      <motion.div key={item.goal.id}
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + i * 0.07 }}
                        className="flex items-center gap-3"
                      >
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-shizuku-pink bg-shizuku-pink-soft shrink-0">
                          {item.goal.importance}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between mb-1">
                            <span className="text-shizuku-ink text-sm font-medium truncate">{item.goal.name}</span>
                            <span className="text-shizuku-ink-light text-xs ml-2 shrink-0">{item.adaptedTarget}m</span>
                          </div>
                          <div className="w-full h-1.5 bg-shizuku-lavender/60 rounded-full overflow-hidden">
                            <div className="h-full rounded-full progress-bar"
                                 style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="font-semibold text-shizuku-ink text-sm">Completed Today</span>
              </div>
              {!user ? (
                <EmptyState label="Sign in to see today's activity" />
              ) : dataLoading ? (
                <div className="py-6 flex justify-center">
                  <div className="w-5 h-5 border-2 border-shizuku-border-strong border-t-shizuku-pink rounded-full animate-spin" />
                </div>
              ) : completedToday.length === 0 ? (
                <EmptyState label="None — log your daily review when you're ready" />
              ) : (
                <div className="space-y-2.5">
                  {completedToday.map((r, i) => (
                    <motion.div key={r.id}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.07 }}
                      className="flex items-center gap-3"
                    >
                      <Clock className="w-3.5 h-3.5 text-shizuku-ink-light shrink-0" />
                      <div className="flex-1">
                        <p className="text-shizuku-ink text-sm">{r.goal?.name ?? 'Goal'}</p>
                        <p className="text-shizuku-ink-light text-xs">{r.actualMinutes} min logged</p>
                      </div>
                      <span className="badge-green">{Math.round(r.completionRate)}%</span>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <div className="divider max-w-6xl mx-auto opacity-50" />

      {/* ── About ── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="grid lg:grid-cols-2 gap-14 items-center"
        >
          <div className="space-y-5">
            <span className="section-label">About</span>
            <h2 className="text-3xl font-display font-bold text-shizuku-ink leading-snug">
              Build consistency that actually lasts.
            </h2>
            <p className="text-shizuku-ink-mid leading-relaxed">
              Most productivity systems try to maximize output. Shizuku asks a different question:
              how do we make sure you <em>keep showing up</em>?
            </p>
            <p className="text-shizuku-ink-mid leading-relaxed">
              The system observes how much you actually complete — not how much you planned —
              and gradually builds your capacity from there. No rigid schedules. No guilt.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: TrendingUp, label: 'Gradual Growth',     desc: 'Increases capacity sustainably' },
                { icon: Target,     label: 'Goal-Focused',       desc: 'Simple 3-input goal system' },
                { icon: Heart,      label: 'Anti-Burnout',       desc: 'Consistency over intensity' },
                { icon: Sparkles,   label: 'Learns Patterns',    desc: 'Adapts to real behavior' },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="glass-card p-4">
                  <Icon className="w-4 h-4 text-shizuku-pink mb-2" />
                  <p className="text-shizuku-ink font-semibold text-sm">{label}</p>
                  <p className="text-shizuku-ink-light text-xs mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative"
            >
              <div className="absolute inset-0 rounded-full bg-shizuku-pink/20 blur-3xl scale-110" />
              <div className="relative w-56 lg:w-72 h-72 lg:h-96">
                {lottieData ? (
                  <LottiePlayer 
                    animationData={lottieData} 
                    loop={true}
                    autoplay={true}
                  />
                ) : (
                  <div className="w-full h-full bg-shizuku-pink/10 rounded-xl animate-pulse" />
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      <div className="divider max-w-6xl mx-auto opacity-50" />

      {/* ── Your Stats (real data only) ── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <span className="section-label">Your Progress</span>
          <h2 className="text-3xl font-display font-bold text-shizuku-ink mt-3 mb-3">
            {user ? 'Your real data, honestly shown' : 'Track what you actually do'}
          </h2>
          <p className="text-shizuku-ink-mid max-w-xl mx-auto text-sm leading-relaxed">
            {user
              ? 'No fake numbers here — only what you\'ve logged.'
              : 'Sign in to see your consistency charts and time distribution.'}
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="glass-card p-6">
            <p className="text-shizuku-ink font-semibold text-sm mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-shizuku-pink" />
              Completion — Last 7 Days
            </p>
            {!user || dataLoading ? (
              <EmptyState label={!user ? 'Sign in to see your chart' : 'Loading…'} />
            ) : !hasChartData ? (
              <EmptyState label="None — start logging daily reviews" />
            ) : (
              <>
                <div className="flex items-end gap-1.5 h-20">
                  {chartData.map((val, i) => (
                    <div key={i} className="flex-1 rounded-t-md transition-all"
                         style={{
                           height: `${Math.max(val, 4)}%`,
                           background: val > 0
                             ? `linear-gradient(180deg, #e879f9, #7c3aed)`
                             : 'rgba(255,255,255,0.3)',
                           opacity: val > 0 ? 1 : 0.4,
                         }} />
                  ))}
                </div>
                <div className="flex justify-between mt-2 text-shizuku-ink-light text-xs">
                  {last7Days.map((d, i) => (
                    <span key={i}>{format(new Date(d), 'EEEEE')}</span>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="glass-card p-6">
            <p className="text-shizuku-ink font-semibold text-sm mb-4">Time Distribution — Today</p>
            {!user || dataLoading ? (
              <EmptyState label={!user ? 'Sign in to see distribution' : 'Loading…'} />
            ) : distribution.length === 0 ? (
              <EmptyState label="None — no time logged today" />
            ) : (
              <div className="flex items-center gap-6">
                <div className="relative w-20 h-20 shrink-0">
                  <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ede9fe" strokeWidth="5" />
                    {(() => {
                      let offset = 0;
                      return distribution.map((item, i) => {
                        const dash = item.pct;
                        const el = (
                          <circle key={item.label} cx="18" cy="18" r="15.9" fill="none"
                            stroke={colors[i % colors.length]} strokeWidth="5"
                            strokeDasharray={`${dash} ${100 - dash}`}
                            strokeDashoffset={-offset}
                            strokeLinecap="round" />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-shizuku-ink font-bold text-[10px]">{totalMinutesToday}m</span>
                  </div>
                </div>
                <div className="space-y-2 flex-1">
                  {distribution.map((item, i) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ background: colors[i % colors.length] }} />
                      <span className="text-shizuku-ink-mid text-xs flex-1 truncate">{item.label}</span>
                      <span className="text-shizuku-ink-light text-xs">{item.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="divider max-w-6xl mx-auto opacity-50" />

      {/* ── AI Chat Teaser ── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="glass-card p-8 lg:p-10"
        >
          <div className="grid lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-4">
              <span className="section-label">AI Companion</span>
              <h2 className="text-2xl font-display font-bold text-shizuku-ink">
                Shizuku reads your patterns and explains them
              </h2>
              <p className="text-shizuku-ink-mid text-sm leading-relaxed">
                She doesn't decide your schedule — she helps you understand it,
                using your real consistency data.
              </p>
              <Link to={user ? '/dashboard/chat' : '/auth'} className="btn-primary inline-flex text-sm">
                <Heart className="w-4 h-4" /> {user ? 'Talk to Shizuku-chan' : 'Get Started'}
              </Link>
            </div>

            <div className="space-y-3">
              {user && hasGoals ? (
                overview.slice(0, 2).map((item, i) => (
                  <div key={item.goal.id} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      i % 2 === 0
                        ? 'chat-bubble-user rounded-br-sm'
                        : 'chat-bubble-ai rounded-bl-sm'
                    }`}>
                      {i % 2 === 0
                        ? `How am I doing with ${item.goal.name}?`
                        : item.insight}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState label={user ? 'None — log some data for Shizuku to analyze' : 'Sign in to chat with Shizuku-chan'} />
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Footer CTA ── */}
      <section className="relative max-w-6xl mx-auto px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="space-y-5"
        >
          <h2 className="text-3xl font-display font-bold text-shizuku-ink">
            Ready to build <span className="text-gradient">real consistency?</span>
          </h2>
          <p className="text-shizuku-ink-mid text-sm max-w-sm mx-auto">
            Create your goals in 2 minutes. No complicated setup.
          </p>
          <Link to={user ? '/dashboard' : '/auth'} className="btn-primary text-sm py-3 px-8 inline-flex">
            {user ? 'Open Dashboard' : "Get Started — It's Free"} <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      <footer className="relative glass-footer px-6 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-shizuku-ink-mid text-sm">
            <Sparkles className="w-4 h-4 text-shizuku-pink" />
            <span className="font-semibold">Shizuku</span>
            <span className="text-shizuku-ink-light">— Consistency Optimization System</span>
          </div>
          <p className="text-shizuku-ink-light text-xs hidden sm:block">
            Built for long-term growth, not short-term hustle.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
