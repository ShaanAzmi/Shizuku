import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const AuthPage: React.FC = () => {
  const { user, login, register, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        toast.success('Welcome back! 🌸');
      } else {
        await register(form.name, form.email, form.password);
        toast.success('Welcome to Shizuku! 🌸');
      }
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : undefined;
      toast.error(msg || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page-gradient flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="orb orb-1 opacity-40" />
        <div className="orb orb-2 opacity-30" />
      </div>

      {/* Back */}
      <button
        onClick={() => navigate('/')}
        className="absolute top-5 left-5 flex items-center gap-1.5 text-shizuku-ink-mid hover:text-shizuku-ink text-sm transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-sm relative z-10"
      >
        <div className="glass-card p-8">
          {/* Logo */}
          <div className="text-center mb-7">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-4"
                 style={{ background: 'linear-gradient(135deg, #d946ef, #a855f7)' }}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-display font-bold text-shizuku-ink">
              {mode === 'login' ? 'Welcome back' : 'Join Shizuku'}
            </h1>
            <p className="text-shizuku-ink-mid text-sm mt-1">
              {mode === 'login' ? 'Continue your consistency journey' : 'Start building sustainable habits'}
            </p>
          </div>

          {/* Mode toggle */}
          <div className="flex p-1 bg-shizuku-bg rounded-xl mb-6">
            {(['login', 'register'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  mode === m
                    ? 'bg-white text-shizuku-pink shadow-card'
                    : 'text-shizuku-ink-mid hover:text-shizuku-ink'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence>
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Name</label>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required={mode === 'register'}
                    className="input-field"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Email</label>
              <input
                type="email" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                required className="input-field"
              />
            </div>

            <div>
              <label className="block text-shizuku-ink text-xs font-semibold mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                  required className="input-field pr-10"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-shizuku-ink-light hover:text-shizuku-ink-mid transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting}
              className="btn-primary w-full justify-center py-3 mt-1 disabled:opacity-50">
              {submitting
                ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                : mode === 'login' ? 'Sign In' : 'Create Account'
              }
            </button>
          </form>

          <p className="text-center text-shizuku-ink-mid text-sm mt-5">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-shizuku-pink font-semibold hover:text-shizuku-pink-light transition-colors">
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
