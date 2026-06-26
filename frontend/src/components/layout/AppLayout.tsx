import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, MessageSquare, LayoutDashboard, Plus, Trash2,
  Settings, LogOut, X,
} from 'lucide-react';

import { useCareerPilotStore } from '@/store/useCareerPilotStore';
import { chatApi } from '@/services/chatApi';

// ─── Nav Item Definition ───────────────────────────────────────────────────────
const NAV_ITEMS = [
  { path: '/chat',      icon: MessageSquare,  label: 'AI Chat',      color: 'violet' },
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',   color: 'cyan' },
];

// ─── Glass Session Item ────────────────────────────────────────────────────────
function SessionItem({
  session, isActive, onClick, onDelete,
}: {
  session: { _id: string; title: string };
  isActive: boolean;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8, height: 0 }}
      onClick={onClick}
      className={`group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-200 overflow-hidden ${
        isActive
          ? 'text-white'
          : 'text-white/40 hover:text-white/70'
      }`}
      style={isActive ? {
        background: 'rgba(124,58,237,0.15)',
        border: '1px solid rgba(124,58,237,0.30)',
      } : {
        background: 'transparent',
        border: '1px solid transparent',
      }}
    >
      {isActive && (
        <motion.div
          layoutId="activeSession"
          className="absolute inset-0 rounded-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(6,182,212,0.06) 100%)',
          }}
        />
      )}
      <MessageSquare className="relative z-10 h-3.5 w-3.5 flex-shrink-0 text-violet-400" />
      <span className="relative z-10 flex-1 truncate text-xs">{session.title}</span>
      <button
        onClick={onDelete}
        className="relative z-10 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded-md hover:text-rose-400 text-white/20"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </motion.button>
  );
}

// ─── Settings Modal ────────────────────────────────────────────────────────────
function SettingsModal({
  isOpen, onClose, settings, updateSettings,
}: {
  isOpen: boolean;
  onClose: () => void;
  settings: any;
  updateSettings: (s: any) => void;
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border shadow-glass-xl z-10"
            style={{
              background: 'linear-gradient(135deg, rgba(13,20,36,0.98) 0%, rgba(10,15,30,0.95) 100%)',
              borderColor: 'rgba(255,255,255,0.10)',
              boxShadow: '0 24px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.07)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: 'rgba(124,58,237,0.20)' }}>
                  <Settings className="h-4 w-4 text-violet-400" />
                </div>
                <h3 className="font-semibold text-white">Prep Settings</h3>
              </div>
              <button
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-white/8"
                style={{ color: 'rgba(255,255,255,0.40)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <div className="space-y-5 px-6 py-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Target Role</label>
                  <input
                    type="text"
                    value={settings.targetRole}
                    onChange={(e) => updateSettings({ targetRole: e.target.value })}
                    placeholder="e.g. Software Engineer"
                    className="input w-full text-xs"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Target Company</label>
                  <input
                    type="text"
                    value={settings.targetCompany}
                    onChange={(e) => updateSettings({ targetCompany: e.target.value })}
                    placeholder="e.g. Google"
                    className="input w-full text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Experience</label>
                  <select
                    value={settings.experienceLevel}
                    onChange={(e) => updateSettings({ experienceLevel: e.target.value as any })}
                    className="input w-full text-xs"
                    style={{ appearance: 'none', cursor: 'pointer' }}
                  >
                    <option value="Junior">Junior (0–2 yrs)</option>
                    <option value="Mid">Mid-Level (2–5 yrs)</option>
                    <option value="Senior">Senior (5+ yrs)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>Focus Mode</label>
                  <select
                    value={settings.prepMode}
                    onChange={(e) => updateSettings({ prepMode: e.target.value as any })}
                    className="input w-full text-xs"
                    style={{ appearance: 'none', cursor: 'pointer' }}
                  >
                    <option value="Mixed">Mixed / General</option>
                    <option value="Technical">Technical Coding</option>
                    <option value="Behavioral">Behavioral & HR</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>
                  AI Model
                  <span className="rounded-md px-1.5 py-0.5 text-[9px] font-mono font-normal" style={{ background: 'rgba(124,58,237,0.20)', color: '#A78BFA' }}>
                    Active Override
                  </span>
                </label>
                <select
                  value={settings.modelSelected}
                  onChange={(e) => updateSettings({ modelSelected: e.target.value })}
                  className="input w-full text-xs"
                  style={{ appearance: 'none', cursor: 'pointer' }}
                >
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Recommended)</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash (High Performance)</option>
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash</option>
                </select>
                <p className="text-[10px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.25)' }}>
                  Models other than gemini-3.1-flash-lite may hit rate limits depending on your API key.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end border-t px-6 py-4" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
              <button onClick={onClose} className="btn-primary px-6 py-2.5">
                Save & Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─── App Layout ────────────────────────────────────────────────────────────────
interface AppLayoutProps {
  children: React.ReactNode;
  showSessions?: boolean;
}

export function AppLayout({ children, showSessions = false }: AppLayoutProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    sessions,
    setSessions,
    activeSessionId,
    setActiveSession,
    removeSession,
    clearMessages,
    settings,
    updateSettings,
  } = useCareerPilotStore();

  useEffect(() => {
    if (showSessions) {
      console.log("[CareerPilot] AppLayout: Fetching sessions list...");
      chatApi.listSessions()
        .then(data => {
          console.log("[CareerPilot] AppLayout: Loaded sessions:", data);
          setSessions(data);
        })
        .catch(err => {
          console.error("[CareerPilot] AppLayout: Failed to load sessions:", err);
        });
    }
  }, [showSessions, setSessions]);

  const handleLogout = () => {
    localStorage.removeItem('careerpilot-access-token');
    setActiveSession(null);
    clearMessages();
    navigate('/auth');
  };

  const handleNewChat = () => {
    setActiveSession(null);
    clearMessages();
    navigate('/chat');
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#030712' }}>
      {/* ── Glass Sidebar ──────────────────────────────────────────────────── */}
      <aside
        className="hidden md:flex w-60 flex-shrink-0 flex-col overflow-hidden relative"
        style={{
          background: 'linear-gradient(180deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
          borderRight: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        {/* Subtle top glow */}
        <div
          className="pointer-events-none absolute top-0 left-0 right-0 h-32 opacity-30"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(124,58,237,0.4) 0%, transparent 70%)' }}
        />

        {/* Logo */}
        <div className="relative flex items-center justify-between px-4 pt-5 pb-4">
          <Link to="/chat" className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl shadow-glow-violet flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)' }}
            >
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-bold text-white tracking-tight">CareerPilot</span>
          </Link>
          {showSessions && (
            <button
              onClick={handleNewChat}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-200 hover:text-violet-400"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.35)',
              }}
              title="New Chat"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="px-3 pb-2">
          {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 mb-0.5 ${
                  isActive ? 'text-white' : 'text-white/40 hover:text-white/70'
                }`}
                style={isActive ? {
                  background: 'rgba(124,58,237,0.15)',
                  border: '1px solid rgba(124,58,237,0.25)',
                } : { border: '1px solid transparent' }}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'rgba(124,58,237,0.10)' }}
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 flex-shrink-0 transition-colors ${isActive ? 'text-violet-400' : 'text-white/30 group-hover:text-white/60'}`} />
                <span className="relative z-10 text-xs">{label}</span>
                {isActive && (
                  <div className="relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="mx-4 my-2" style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

        {/* Session List */}
        {showSessions && (
          <div className="flex-1 overflow-y-auto px-3 py-1">
            <p className="mb-2 px-2 text-[9px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.20)' }}>
              Recent Chats
            </p>
            {sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <MessageSquare className="h-6 w-6 mb-2" style={{ color: 'rgba(255,255,255,0.12)' }} />
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.18)' }}>No chats yet</p>
              </div>
            ) : (
              <AnimatePresence>
                {sessions.map(session => (
                  <SessionItem
                    key={session._id}
                    session={session}
                    isActive={session._id === activeSessionId}
                    onClick={() => {
                      console.log("[CareerPilot] AppLayout: Selecting session:", session._id);
                      setActiveSession(session._id);
                      navigate('/chat');
                    }}
                    onDelete={async (e) => {
                      e.stopPropagation();
                      try {
                        await chatApi.deleteSession(session._id);
                        removeSession(session._id);
                      } catch (err) {
                        console.error("Failed to delete session:", err);
                      }
                    }}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>
        )}

        {!showSessions && <div className="flex-1" />}

        {/* Bottom actions */}
        <div
          className="relative px-3 py-3 space-y-0.5"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.10)' }}
        >
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all duration-200 hover:bg-white/5"
            style={{ color: 'rgba(255,255,255,0.45)', fontSize: '12px' }}
          >
            <Settings className="h-3.5 w-3.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.30)' }} />
            Prep Settings
          </button>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all duration-200 hover:bg-rose-500/8"
            style={{ color: 'rgba(251,113,133,0.70)', fontSize: '12px' }}
          >
            <LogOut className="h-3.5 w-3.5 flex-shrink-0 text-rose-400/50" />
            Log Out
          </button>
          <p
            className="text-center pt-1 font-mono"
            style={{ color: 'rgba(255,255,255,0.15)', fontSize: '9px' }}
          >
            {settings.modelSelected}
          </p>
        </div>
      </aside>

      {/* ── Page Content ──────────────────────────────────────────────────── */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {children}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        updateSettings={updateSettings}
      />
    </div>
  );
}
