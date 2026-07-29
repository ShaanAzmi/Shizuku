import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../lib/api';
import type { CalendarDay } from '../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isToday, isSameDay } from 'date-fns';

const getHeatColor = (pct: number) => {
  if (pct === 0) return '#f5f3ff';
  if (pct < 40)  return '#f0e7ff';
  if (pct < 60)  return '#ddd6fe';
  if (pct < 80)  return '#c4b5fd';
  return '#d946ef';
};

const getTextColor = (pct: number) => pct >= 60 ? '#ffffff' : '#6b5b7a';

const CalendarPage: React.FC = () => {
  const [date, setDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<CalendarDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);

  useEffect(() => { loadCalendar(); }, [date]);

  const loadCalendar = async () => {
    try {
      const res = await api.get(`/stats/calendar?year=${date.getFullYear()}&month=${date.getMonth() + 1}`);
      setCalendarData(res.data.calendar);
    } catch { /* no data */ }
  };

  const days = eachDayOfInterval({ start: startOfMonth(date), end: endOfMonth(date) });
  const startPad = getDay(startOfMonth(date));
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const getDayData = (d: Date) => calendarData.find(c => c.date === format(d, 'yyyy-MM-dd'));

  const totalMinutes = calendarData.reduce((s, d) => s + d.totalMinutes, 0);
  const activeDays = calendarData.filter(d => d.totalMinutes > 0).length;
  const avgCompletion = calendarData.length > 0
    ? Math.round(calendarData.reduce((s,d) => s + d.avgCompletion, 0) / calendarData.length) : 0;

  return (
    <div className="p-6 lg:p-8 max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-display font-bold text-shizuku-ink">Calendar</h1>
        <p className="text-shizuku-ink-mid text-sm mt-0.5">Your consistency at a glance — darker = better.</p>
      </div>

      {/* Month stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { l: 'Active Days',    v: activeDays.toString() },
          { l: 'Total Focused', v: `${Math.floor(totalMinutes/60)}h ${totalMinutes%60}m` },
          { l: 'Avg Completion',v: `${avgCompletion}%` },
        ].map(({ l, v }) => (
          <div key={l} className="card p-3 text-center">
            <p className="text-shizuku-pink font-display font-bold text-base">{v}</p>
            <p className="text-shizuku-ink-light text-xs mt-0.5">{l}</p>
          </div>
        ))}
      </div>

      {/* Calendar card */}
      <div className="card p-5">
        {/* Navigation */}
        <div className="flex items-center justify-between mb-5">
          <button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth()-1, 1))}
            className="p-2 rounded-lg hover:bg-shizuku-pink-soft text-shizuku-ink-mid hover:text-shizuku-pink transition-all">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-shizuku-ink font-display font-bold">{format(date, 'MMMM yyyy')}</h2>
          <button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth()+1, 1))}
            className="p-2 rounded-lg hover:bg-shizuku-pink-soft text-shizuku-ink-mid hover:text-shizuku-pink transition-all">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {dayNames.map(d => <div key={d} className="text-center text-shizuku-ink-light text-xs py-1 font-semibold">{d}</div>)}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: startPad }).map((_, i) => <div key={`p${i}`} />)}
          {days.map(day => {
            const data = getDayData(day);
            const today = isToday(day);
            const selected = selectedDay && isSameDay(new Date(selectedDay.date), day);
            const pct = data?.avgCompletion || 0;
            return (
              <motion.button key={day.toISOString()}
                whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDay(data || null)}
                className={`aspect-square rounded-lg flex items-center justify-center text-xs font-semibold transition-all duration-150
                  ${today ? 'ring-2 ring-shizuku-pink ring-offset-1' : ''}
                  ${selected ? 'ring-2 ring-shizuku-purple ring-offset-1' : ''}
                `}
                style={{ background: getHeatColor(pct), color: getTextColor(pct) }}
              >
                {format(day, 'd')}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-2 mt-4">
          <span className="text-shizuku-ink-light text-xs">Less</span>
          {[0, 30, 55, 80, 100].map(p => (
            <div key={p} className="w-4 h-4 rounded" style={{ background: getHeatColor(p) }} />
          ))}
          <span className="text-shizuku-ink-light text-xs">More</span>
        </div>
      </div>

      {/* Day detail */}
      {selectedDay && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="card p-4 border-shizuku-border-strong">
          <h3 className="text-shizuku-ink font-bold text-sm mb-3">
            {format(new Date(selectedDay.date), 'EEEE, MMMM d')}
          </h3>
          <div className="flex gap-6">
            <div>
              <p className="text-shizuku-pink font-display font-bold text-2xl">{selectedDay.avgCompletion}%</p>
              <p className="text-shizuku-ink-light text-xs">Avg completion</p>
            </div>
            <div>
              <p className="text-shizuku-ink font-display font-bold text-2xl">{selectedDay.totalMinutes}m</p>
              <p className="text-shizuku-ink-light text-xs">Total focused</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default CalendarPage;
