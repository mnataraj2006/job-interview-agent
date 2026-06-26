import { motion } from 'framer-motion';
import { Trophy, Target, TrendingUp, CheckCircle, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts';
import { InterviewSummaryData } from '@/types/ai.types';

interface InterviewSummaryProps {
  data: InterviewSummaryData;
}

function getScoreConfig(score: number) {
  if (score >= 75) return { color: '#34D399', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.30)', glow: 'rgba(52,211,153,0.30)' };
  if (score >= 50) return { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.30)',  glow: 'rgba(251,191,36,0.30)' };
  return { color: '#FB7185', bg: 'rgba(251,113,133,0.12)', border: 'rgba(251,113,133,0.30)', glow: 'rgba(251,113,133,0.30)' };
}

export function InterviewSummary({ data }: InterviewSummaryProps) {
  const {
    overallScore = 0,
    totalQuestions = 0,
    role,
    company,
    strengthsSummary = [],
    weaknessesSummary = [],
    recommendations = [],
  } = data;

  const cfg = getScoreConfig(overallScore);

  const chartData = [
    { name: 'Score', value: overallScore,        fill: cfg.color },
    { name: 'Gap',   value: 100 - overallScore,  fill: 'rgba(255,255,255,0.04)' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl p-6"
      style={{
        background: 'linear-gradient(135deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Top accent gradient line */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${cfg.color}80 30%, ${cfg.color}80 70%, transparent)` }}
      />

      {/* Header */}
      <div className="relative mb-5 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-bold text-white">Interview Complete!</h3>
          </div>
          {(role || company) && (
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {role}{role && company && ' @ '}{company}
            </p>
          )}
          {totalQuestions > 0 && (
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.28)' }}>
              {totalQuestions} questions answered
            </p>
          )}
        </div>

        {/* Score circle */}
        <div className="text-center">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-2xl text-3xl font-black"
            style={{
              background: cfg.bg,
              border: `2px solid ${cfg.border}`,
              color: cfg.color,
              boxShadow: `0 0 24px ${cfg.glow}`,
            }}
          >
            {overallScore}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>Overall</p>
        </div>
      </div>

      {/* Bar chart */}
      <div className="mb-5 h-8">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
            <XAxis type="number" hide domain={[0, 100]} />
            <YAxis type="category" hide />
            <Bar dataKey="value" radius={[4, 4, 4, 4]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-4">
        {strengthsSummary.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Strengths</span>
            </div>
            <ul className="space-y-1">
              {strengthsSummary.map((s, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.06 }}
                  className="flex items-start gap-2 text-xs leading-relaxed"
                  style={{ color: 'rgba(255,255,255,0.58)' }}
                >
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-emerald-400" />
                  {s}
                </motion.li>
              ))}
            </ul>
          </div>
        )}

        {weaknessesSummary.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5 text-rose-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-rose-400">Areas to Improve</span>
            </div>
            <ul className="space-y-1">
              {weaknessesSummary.map((w, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.06 }}
                  className="flex items-start gap-2 text-xs leading-relaxed"
                  style={{ color: 'rgba(255,255,255,0.58)' }}
                >
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-rose-400" />
                  {w}
                </motion.li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div
          className="rounded-xl p-3"
          style={{
            background: 'rgba(124,58,237,0.07)',
            border: '1px solid rgba(124,58,237,0.20)',
          }}
        >
          <div className="mb-2 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-violet-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-violet-400">Next Steps</span>
          </div>
          <ul className="space-y-1">
            {recommendations.map((r, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 + i * 0.06 }}
                className="flex items-start gap-2 text-xs leading-relaxed"
                style={{ color: 'rgba(255,255,255,0.58)' }}
              >
                <TrendingUp className="mt-0.5 h-3 w-3 flex-shrink-0 text-violet-400" />
                {r}
              </motion.li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
}
