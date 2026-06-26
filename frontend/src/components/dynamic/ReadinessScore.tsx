import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { ReadinessScoreData } from '@/types/ai.types';

interface ReadinessScoreProps {
  data: ReadinessScoreData;
}

function getScoreConfig(score: number) {
  if (score >= 75) return {
    color: '#34D399',
    glow: 'rgba(52,211,153,0.30)',
    gradientFrom: '#34D399',
    gradientTo: '#06B6D4',
    label: 'Interview Ready',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  };
  if (score >= 50) return {
    color: '#FBBF24',
    glow: 'rgba(251,191,36,0.30)',
    gradientFrom: '#FBBF24',
    gradientTo: '#F59E0B',
    label: 'Getting There',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  };
  return {
    color: '#FB7185',
    glow: 'rgba(251,113,133,0.30)',
    gradientFrom: '#FB7185',
    gradientTo: '#F43F5E',
    label: 'Needs Practice',
    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
  };
}

const BREAKDOWN_LABELS: Record<string, string> = {
  dsa: 'DSA', oop: 'OOP', dbms: 'DBMS', os: 'OS', cn: 'Networks', hr: 'HR',
};

export function ReadinessScore({ data }: ReadinessScoreProps) {
  const { score, breakdown, message } = data;
  const config = getScoreConfig(score);
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl p-6"
      style={{
        background: 'linear-gradient(135deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Background glow */}
      <div
        className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full opacity-20"
        style={{ background: `radial-gradient(circle, ${config.glow} 0%, transparent 70%)` }}
      />

      {/* Header */}
      <div className="relative flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="h-3.5 w-3.5 text-violet-400" />
            <p className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>Readiness Score</p>
          </div>
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${config.badge}`}
          >
            {config.label}
          </span>
          {message && (
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>{message}</p>
          )}
        </div>

        {/* SVG Ring */}
        <div className="relative flex h-28 w-28 flex-shrink-0 items-center justify-center">
          {/* Glow behind ring */}
          <div
            className="absolute inset-0 rounded-full opacity-30"
            style={{ background: `radial-gradient(circle, ${config.glow} 0%, transparent 65%)` }}
          />

          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 120 120">
            {/* Track */}
            <circle
              cx="60" cy="60" r={r}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="8"
            />
            {/* Gradient definition */}
            <defs>
              <linearGradient id={`ring-grad-${score}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={config.gradientFrom} />
                <stop offset="100%" stopColor={config.gradientTo} />
              </linearGradient>
            </defs>
            {/* Animated progress arc */}
            <motion.circle
              cx="60" cy="60" r={r}
              fill="none"
              stroke={`url(#ring-grad-${score})`}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
              style={{ filter: `drop-shadow(0 0 6px ${config.color}70)` }}
            />
          </svg>

          {/* Center value */}
          <div className="relative text-center">
            <motion.span
              className="text-3xl font-black text-white block"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7, duration: 0.4, type: 'spring' }}
            >
              {score}
            </motion.span>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>/ 100</span>
          </div>
        </div>
      </div>

      {/* Breakdown bars */}
      {breakdown && Object.keys(breakdown).length > 0 && (
        <div
          className="relative space-y-2.5 border-t pt-4"
          style={{ borderColor: 'rgba(255,255,255,0.07)' }}
        >
          {Object.entries(breakdown).map(([key, val], i) => {
            if (val === undefined) return null;
            const barConfig = getScoreConfig(val);
            return (
              <motion.div
                key={key}
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.07, duration: 0.4 }}
              >
                <span className="w-14 text-right text-[10px] font-medium" style={{ color: 'rgba(255,255,255,0.40)' }}>
                  {BREAKDOWN_LABELS[key] ?? key.toUpperCase()}
                </span>
                <div className="flex-1 overflow-hidden rounded-full" style={{ height: '5px', background: 'rgba(255,255,255,0.07)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${barConfig.gradientFrom}, ${barConfig.gradientTo})`,
                      boxShadow: `0 0 6px ${barConfig.color}50`,
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${val}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut', delay: 0.6 + i * 0.07 }}
                  />
                </div>
                <span
                  className="w-9 text-right text-xs font-semibold"
                  style={{ color: barConfig.color, fontVariantNumeric: 'tabular-nums' }}
                >
                  {val}%
                </span>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
