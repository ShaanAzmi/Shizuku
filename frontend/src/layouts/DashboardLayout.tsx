import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Target, ClipboardList, Calendar, BarChart3,
  MessageCircleHeart, Settings, LogOut, Menu, Sparkles, Home
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/',                    label: 'Home',              icon: Home },
  { to: '/dashboard',          label: 'Dashboard',         icon: LayoutDashboard,   end: true },
  { to: '/dashboard/goals',    label: 'Goals',             icon: Target },
  { to: '/dashboard/review',   label: 'Daily Review',      icon: ClipboardList },
  { to: '/dashboard/calendar', label: 'Calendar',          icon: Calendar },
  { to: '/dashboard/stats',    label: 'Statistics',        icon: BarChart3 },
  { to: '/dashboard/chat',     label: 'Talk to Shizuku',   icon: MessageCircleHeart },
  { to: '/dashboard/settings', label: 'Settings',          icon: Settings },
];

const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  const SidebarContent = ({ mobile = false }) => (
    <div className={`flex flex-col h-full ${mobile ? 'p-5' : 'p-4'}`}>
      {/* Logo — links home */}
      <a href="/" className="flex items-center gap-2.5 mb-6 px-1 group">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
             style={{ background: 'linear-gradient(135deg, #e879f9, #a855f7)' }}>
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-shizuku-ink text-sm leading-none">Shizuku</p>
          <p className="text-shizuku-ink-light text-[10px] mt-0.5">Consistency System</p>
        </div>
      </a>

      {/* User chip */}
      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-shizuku-pink-soft border border-shizuku-border mb-5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
             style={{ background: 'linear-gradient(135deg, #e879f9, #a855f7)' }}>
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-shizuku-ink font-semibold text-xs truncate">{user?.name}</p>
          <p className="text-shizuku-ink-light text-[10px] truncate">{user?.email}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => mobile && setMobileOpen(false)}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
            {item.label === 'Talk to Shizuku' && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-shizuku-pink" />
            )}
          </NavLink>
        ))}
      </nav>

      <div className="divider my-3" />

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="nav-item w-full text-left text-red-500 hover:text-red-600 hover:bg-red-50"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>
    </div>
  );

  return (
    <div className="flex h-screen bg-page-gradient overflow-hidden relative">
      {/* Decorative orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="orb orb-1 opacity-30" />
        <div className="orb orb-2 opacity-25" />
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 glass-sidebar relative z-10">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/30 z-40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }} animate={{ x: 0 }} exit={{ x: -240 }}
              transition={{ type: 'spring', damping: 28, stiffness: 200 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-56 glass-sidebar z-50"
            >
              <SidebarContent mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 glass-nav relative z-10">
          <button onClick={() => setMobileOpen(true)} className="p-1.5 rounded-lg hover:bg-shizuku-pink-soft text-shizuku-ink-mid">
            <Menu className="w-5 h-5" />
          </button>
          <a href="/" className="flex items-center gap-2 flex-1">
            <Sparkles className="w-4 h-4 text-shizuku-pink" />
            <span className="font-display font-bold text-shizuku-ink text-sm">Shizuku</span>
          </a>
          <a href="/" className="btn-ghost text-xs py-1.5 px-2.5">
            <Home className="w-3.5 h-3.5" /> Home
          </a>
        </header>

        <main className="flex-1 overflow-y-auto relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
