import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  MessageSquare, Zap, BookOpen, BarChart2, Clock,
  Brain, Target, ArrowRight,
} from 'lucide-react';

import { useCareerPilotStore } from '@/store/useCareerPilotStore';
import { ReadinessScore } from '@/components/dynamic/ReadinessScore';
import { TopicChecklist } from '@/components/dynamic/TopicChecklist';
import { RoadmapCard } from '@/components/dynamic/RoadmapCard';
import { AppLayout } from '@/components/layout/AppLayout';

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  delay = 0,
}: {
  icon: any;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2, scale: 1.01 }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        backdropFilter: 'blur(16px)',
      }}
    >
      {/* Background glow */}
      <div
        className="pointer-events-none absolute -top-6 -right-6 h-24 w-24 rounded-full opacity-20"
        style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium mb-1" style={{ color: 'rgba(255,255,255,0.40)' }}>{label}</p>
          <p className="text-3xl font-black text-white">{value}</p>
          {sub && <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.30)' }}>{sub}</p>}
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ background: `${color}20`, border: `1px solid ${color}40` }}
        >
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
      </div>
    </motion.div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────────
function EmptyDashboard() {
  const FEATURES = [
    { icon: Zap,      title: 'Readiness Score',  desc: 'Track your interview readiness in real-time', color: '#8B5CF6' },
    { icon: BookOpen, title: 'Study Roadmap',     desc: 'Get a personalized week-by-week study plan', color: '#06B6D4' },
    { icon: Clock,    title: 'Topic Checklist',   desc: 'Monitor and complete your study topics',      color: '#10B981' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      {/* Animated icon */}
      <div className="relative mb-8">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 m-auto h-32 w-32"
        >
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #06B6D4)', boxShadow: '0 0 8px rgba(124,58,237,0.6)' }}
          />
        </motion.div>
        <div
          className="flex h-24 w-24 items-center justify-center rounded-3xl"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.20) 0%, rgba(6,182,212,0.15) 100%)',
            border: '1px solid rgba(124,58,237,0.30)',
            boxShadow: '0 0 40px rgba(124,58,237,0.20)',
          }}
        >
          <BarChart2 className="h-12 w-12" style={{ color: '#8B5CF6' }} />
        </div>
      </div>

      <h2 className="mb-3 text-3xl font-black text-white tracking-tight">Your Dashboard is Empty</h2>
      <p className="mb-8 max-w-md text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
        Start a conversation with CareerPilot AI to unlock your personalized readiness score, study roadmap, and topic checklist.
      </p>

      <Link
        to="/chat"
        className="inline-flex items-center gap-2.5 rounded-xl px-6 py-3 font-semibold text-white transition-all duration-200 mb-14"
        style={{
          background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
          boxShadow: '0 4px 20px rgba(124,58,237,0.40), inset 0 1px 0 rgba(255,255,255,0.12)',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 6px 28px rgba(124,58,237,0.55), inset 0 1px 0 rgba(255,255,255,0.15)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 4px 20px rgba(124,58,237,0.40), inset 0 1px 0 rgba(255,255,255,0.12)'; }}
      >
        <MessageSquare className="h-4 w-4" />
        Start Chatting
        <ArrowRight className="h-4 w-4" />
      </Link>

      {/* Feature hints */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 w-full max-w-2xl">
        {FEATURES.map(({ icon: Icon, title, desc, color }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.10, duration: 0.5 }}
            className="rounded-2xl p-4 text-left"
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div
              className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: `${color}18`, border: `1px solid ${color}30` }}
            >
              <Icon className="h-4.5 w-4.5" style={{ color }} />
            </div>
            <h3 className="mb-1 text-sm font-semibold text-white">{title}</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>{desc}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Dashboard Page ────────────────────────────────────────────────────────────
export function DashboardPage() {
  const { readinessScore, topicChecklist, roadmap } = useCareerPilotStore();
  const hasContent = readinessScore.overall > 0 || topicChecklist.length > 0 || roadmap.length > 0;

  // Compute stats
  const completedTopics = topicChecklist.filter(t => t.completed).length;
  const completedWeeks = roadmap.filter(w => w.completed).length;

  return (
    <AppLayout>
      <div className="flex flex-1 flex-col overflow-hidden" style={{ background: '#030712' }}>
        {/* ── Header ───────────────────────────────────────────────────────── */}
        <header
          className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{
            background: 'rgba(3,7,18,0.85)',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div>
            <h1 className="text-base font-bold text-white">Dashboard</h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
              {hasContent
                ? `Last updated: ${readinessScore.lastUpdated ? new Date(readinessScore.lastUpdated).toLocaleDateString() : 'Today'}`
                : 'Start chatting to populate your dashboard'}
            </p>
          </div>

          <Link
            to="/chat"
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-all duration-200"
            style={{
              background: 'rgba(124,58,237,0.20)',
              border: '1px solid rgba(124,58,237,0.35)',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(124,58,237,0.30)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(124,58,237,0.20)'; }}
          >
            <MessageSquare className="h-4 w-4 text-violet-400" />
            Open AI Chat
          </Link>
        </header>

        {/* ── Main Content ─────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
          {!hasContent ? (
            <EmptyDashboard />
          ) : (
            <div className="mx-auto max-w-6xl space-y-6">
              {/* Stats Row */}
              {readinessScore.overall > 0 && (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <StatCard
                    icon={Zap}
                    label="Readiness Score"
                    value={`${readinessScore.overall}%`}
                    sub={readinessScore.overall >= 75 ? 'Interview Ready' : readinessScore.overall >= 50 ? 'Getting There' : 'Keep Practicing'}
                    color="#8B5CF6"
                    delay={0}
                  />
                  <StatCard
                    icon={Brain}
                    label="Topics Mastered"
                    value={completedTopics}
                    sub={`of ${topicChecklist.length} total`}
                    color="#06B6D4"
                    delay={0.08}
                  />
                  <StatCard
                    icon={BookOpen}
                    label="Weeks Completed"
                    value={completedWeeks}
                    sub={`of ${roadmap.length} in roadmap`}
                    color="#10B981"
                    delay={0.16}
                  />
                  <StatCard
                    icon={Target}
                    label="DSA Score"
                    value={readinessScore.dsa ? `${readinessScore.dsa}%` : '—'}
                    sub="Core skill"
                    color="#F59E0B"
                    delay={0.24}
                  />
                </div>
              )}

              {/* Main Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Readiness */}
                {readinessScore.overall > 0 && (
                  <div className="lg:col-span-1">
                    <ReadinessScore
                      data={{
                        score: readinessScore.overall,
                        breakdown: {
                          dsa:  readinessScore.dsa  || undefined,
                          oop:  readinessScore.oop  || undefined,
                          dbms: readinessScore.dbms || undefined,
                          os:   readinessScore.os   || undefined,
                          cn:   readinessScore.cn   || undefined,
                          hr:   readinessScore.hr   || undefined,
                        },
                      }}
                    />
                  </div>
                )}

                {/* Checklist */}
                {topicChecklist.length > 0 && (
                  <div className={readinessScore.overall > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
                    <TopicChecklist data={{ topics: topicChecklist }} />
                  </div>
                )}
              </div>

              {/* Roadmap */}
              {roadmap.length > 0 && (
                <RoadmapCard data={{ weeks: roadmap, totalWeeks: roadmap.length }} />
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
