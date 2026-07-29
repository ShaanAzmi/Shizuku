import React from 'react';
import { motion } from 'framer-motion';
import { Bell, Info, Sparkles, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const notifications = { dailyReminder: true, weeklyInsights: true, milestones: true };

  return (
    <div className="p-6 lg:p-8 max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-display font-bold text-shizuku-ink">Settings</h1>
        <p className="text-shizuku-ink-mid text-sm mt-0.5">Manage your Shizuku experience.</p>
      </div>

      {/* Profile */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="card p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shrink-0"
             style={{ background: 'linear-gradient(135deg, #d946ef, #a855f7)' }}>
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <h2 className="text-shizuku-ink font-bold">{user?.name}</h2>
          <p className="text-shizuku-ink-mid text-sm">{user?.email}</p>
          <div className="flex items-center gap-1.5 mt-1.5">
            <Sparkles className="w-3 h-3 text-shizuku-pink" />
            <span className="text-shizuku-pink text-xs font-semibold">Consistency Seeker</span>
          </div>
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-shizuku-pink" />
          <h3 className="text-shizuku-ink font-semibold text-sm">Notifications</h3>
          <span className="badge-gray ml-auto">Coming soon</span>
        </div>
        <div className="space-y-3 opacity-50 pointer-events-none">
          {Object.entries(notifications).map(([key, val]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-shizuku-ink-mid text-sm capitalize">
                {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
              </span>
              <button
                className={`w-10 h-5.5 rounded-full transition-all duration-300 relative ${val ? '' : 'bg-shizuku-border'}`}
                style={val ? { background: 'linear-gradient(135deg, #d946ef, #a855f7)' } : {}}
              >
                <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all duration-300 shadow-sm ${val ? 'left-5.5' : 'left-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </motion.div>

      {/* App info */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Info className="w-4 h-4 text-shizuku-pink" />
          <h3 className="text-shizuku-ink font-semibold text-sm">App Info</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Version', value: '1.0.0 MVP' },
            { label: 'AI Engine', value: 'Mock (Ollama — Phase 7)' },
            { label: 'Consistency Engine', value: 'Mathematical v1' },
          ].map(item => (
            <div key={item.label} className="flex justify-between py-2 border-b border-shizuku-border last:border-0">
              <span className="text-shizuku-ink-mid text-sm">{item.label}</span>
              <span className="text-shizuku-ink font-medium text-sm">{item.value}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Roadmap */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="card p-5 bg-shizuku-pink-soft border-shizuku-border-strong">
        <h3 className="text-shizuku-ink font-semibold text-sm mb-3">Coming Next</h3>
        <div className="space-y-2">
          {['Ollama local LLM integration','3D anime avatar','Unlockable cosmetics & outfits','Achievement system','Mobile app'].map(item => (
            <div key={item} className="flex items-center gap-2 text-shizuku-ink-mid text-sm">
              <ChevronRight className="w-3 h-3 text-shizuku-pink shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsPage;
