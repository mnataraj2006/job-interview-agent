import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogIn, UserPlus, Mail, Lock, User, Loader2, Sparkles,
  AlertCircle, BrainCircuit, Target, Zap, ArrowRight,
} from 'lucide-react';
import axios from 'axios';

// ─── Feature Highlights ────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'AI-Powered Prep',
    desc: 'Personalized coaching powered by Google Gemini',
    color: '#8B5CF6',
    glow: 'rgba(139,92,246,0.3)',
  },
  {
    icon: Target,
    title: 'Smart Roadmaps',
    desc: 'Week-by-week plans tailored to your target company',
    color: '#06B6D4',
    glow: 'rgba(6,182,212,0.3)',
  },
  {
    icon: Zap,
    title: 'Real-Time Feedback',
    desc: 'Know your readiness score before the actual interview',
    color: '#10B981',
    glow: 'rgba(16,185,129,0.3)',
  },
];

// ─── Auth Page ─────────────────────────────────────────────────────────────────
export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin ? { email, password } : { name, email, password };
      const { data } = await axios.post(endpoint, payload);

      const token = data.data?.accessToken;
      if (token) {
        localStorage.setItem('careerpilot-access-token', token);
        navigate('/chat');
      } else {
        throw new Error('Authentication succeeded but token was not returned.');
      }
    } catch (err: any) {
      let msg = err.response?.data?.message || err.message || 'Authentication failed. Please try again.';
      if (err.response?.data?.details) {
        const details = err.response.data.details;
        const messages = Object.entries(details)
          .map(([field, msgs]: [string, any]) => `${field}: ${msgs.join(', ')}`)
          .join('; ');
        msg = `Validation failed: ${messages}`;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden" style={{ background: '#030712' }}>
      {/* ── Animated Background ───────────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0">
        {/* Aurora orbs */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -left-32 h-[600px] w-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.20) 0%, transparent 70%)' }}
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.10, 0.18, 0.10] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          className="absolute -bottom-32 -right-32 h-[500px] w-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.18) 0%, transparent 70%)' }}
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.08, 0.15, 0.08] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
          className="absolute top-1/2 left-1/3 h-[400px] w-[400px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)' }}
        />

        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* ── Left Panel (Desktop Only) ─────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center px-16 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Logo */}
          <div className="flex items-center gap-3 mb-12">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
                boxShadow: '0 0 30px rgba(124,58,237,0.40), 0 0 60px rgba(124,58,237,0.15)',
              }}
            >
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">CareerPilot</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl font-black text-white mb-4 leading-[1.1] tracking-tight">
            Land your{' '}
            <span
              className="inline-block"
              style={{
                background: 'linear-gradient(135deg, #A78BFA 0%, #22D3EE 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              dream role
            </span>
          </h1>
          <p className="text-lg mb-12" style={{ color: 'rgba(255,255,255,0.50)' }}>
            AI-powered interview preparation that actually works. Built for ambitious engineers.
          </p>

          {/* Feature cards */}
          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, desc, color, glow }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-4 rounded-2xl p-4 transition-all duration-300"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `${glow}20`, border: `1px solid ${glow}` }}
                >
                  <Icon className="h-5 w-5" style={{ color }} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white mb-0.5">{title}</p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── Right Panel — Auth Card ────────────────────────────────────────────── */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          {/* Glass Card */}
          <div
            className="overflow-hidden rounded-3xl"
            style={{
              background: 'linear-gradient(135deg, rgba(13,20,36,0.95) 0%, rgba(10,15,30,0.92) 100%)',
              border: '1px solid rgba(255,255,255,0.10)',
              boxShadow: '0 24px 80px rgba(0,0,0,0.60), inset 0 1px 0 rgba(255,255,255,0.07)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
            }}
          >
            {/* Top gradient accent line */}
            <div
              className="h-px w-full"
              style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(124,58,237,0.6) 30%, rgba(6,182,212,0.6) 70%, transparent 100%)' }}
            />

            <div className="p-8">
              {/* Mobile Logo */}
              <div className="flex flex-col items-center mb-7 lg:hidden">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl mb-3"
                  style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)', boxShadow: '0 0 24px rgba(124,58,237,0.40)' }}
                >
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <h1
                  className="text-2xl font-black"
                  style={{
                    background: 'linear-gradient(135deg, #A78BFA 0%, #22D3EE 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  CareerPilot
                </h1>
              </div>

              {/* Tab switcher */}
              <div
                className="flex rounded-xl p-1 mb-7"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                {(['Sign In', 'Sign Up'] as const).map((tab) => {
                  const active = (tab === 'Sign In') === isLogin;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => { setIsLogin(tab === 'Sign In'); setError(null); }}
                      className="flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 cursor-pointer"
                      style={active ? {
                        background: 'rgba(124,58,237,0.25)',
                        color: '#C4B5FD',
                        boxShadow: '0 2px 8px rgba(124,58,237,0.20)',
                      } : {
                        color: 'rgba(255,255,255,0.40)',
                      }}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              {/* Title */}
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">
                  {isLogin ? 'Welcome back' : 'Create account'}
                </h2>
                <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.40)' }}>
                  {isLogin
                    ? 'Sign in to continue your interview prep'
                    : 'Start your journey to landing your dream role'}
                </p>
              </div>

              {/* Google OAuth */}
              <button
                onClick={handleGoogleAuth}
                type="button"
                className="flex w-full items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 mb-5 cursor-pointer"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.10)',
                  color: 'rgba(255,255,255,0.80)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.09)';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.18)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.10)';
                }}
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              {/* Divider */}
              <div className="relative flex items-center justify-center mb-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full" style={{ height: '1px', background: 'rgba(255,255,255,0.07)' }} />
                </div>
                <span className="relative px-3 text-xs uppercase tracking-wider" style={{ background: 'rgba(13,20,36,0.95)', color: 'rgba(255,255,255,0.30)' }}>
                  or
                </span>
              </div>

              {/* Error */}
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginBottom: 20 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm overflow-hidden"
                    style={{
                      background: 'rgba(244,63,94,0.10)',
                      border: '1px solid rgba(244,63,94,0.25)',
                      color: '#FB7185',
                    }}
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {!isLogin && (
                    <motion.div
                      key="name-field"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-1.5 pb-0.5">
                        <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Full Name</label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'rgba(255,255,255,0.25)' }} />
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your name"
                            className="input w-full pl-10"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'rgba(255,255,255,0.25)' }} />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input w-full pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'rgba(255,255,255,0.25)' }} />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="input w-full pl-10"
                    />
                  </div>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: loading ? 1 : 1.01, y: loading ? 0 : -1 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl py-3 text-sm font-semibold text-white transition-all duration-200 mt-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: loading
                      ? 'rgba(124,58,237,0.50)'
                      : 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                    boxShadow: loading ? 'none' : '0 4px 20px rgba(124,58,237,0.40), inset 0 1px 0 rgba(255,255,255,0.12)',
                  }}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : isLogin ? (
                    <>
                      <LogIn className="h-4 w-4" />
                      Sign In
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Create Account
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </div>

          {/* Footer note */}
          <p className="mt-5 text-center text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>
            By continuing, you agree to CareerPilot's Terms of Service
          </p>
        </motion.div>
      </div>
    </div>
  );
}
