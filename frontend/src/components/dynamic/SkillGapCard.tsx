import { motion } from 'framer-motion';
import { AlertOctagon, TrendingUp } from 'lucide-react';
import { SkillGapCardData } from '@/types/ai.types';

interface SkillGapCardProps {
  data: SkillGapCardData;
}

const priorityConfig = {
  critical: { color: '#FB7185', bg: 'rgba(251,113,133,0.12)', border: 'rgba(251,113,133,0.28)', label: 'Critical', glow: 'rgba(251,113,133,0.25)' },
  high:     { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.28)',  label: 'High',     glow: 'rgba(251,191,36,0.25)' },
  medium:   { color: '#A78BFA', bg: 'rgba(167,139,250,0.12)', border: 'rgba(167,139,250,0.28)', label: 'Medium',   glow: 'rgba(167,139,250,0.25)' },
  low:      { color: '#34D399', bg: 'rgba(52,211,153,0.12)',  border: 'rgba(52,211,153,0.28)',  label: 'Low',      glow: 'rgba(52,211,153,0.25)' },
};

export function SkillGapCard({ data }: SkillGapCardProps) {
  const { role, company, gaps = [], summary } = data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: 'linear-gradient(135deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Header */}
      <div className="relative mb-4 flex items-center gap-3">
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'rgba(251,113,133,0.12)', border: '1px solid rgba(251,113,133,0.25)' }}
        >
          <AlertOctagon className="h-5 w-5 text-rose-400" />
        </div>
        <div>
          <h3 className="font-semibold text-white">Skill Gap Analysis</h3>
          {(role || company) && (
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>
              {role}{role && company && ' · '}{company}
            </p>
          )}
        </div>
      </div>

      {summary && (
        <p className="mb-4 text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>{summary}</p>
      )}

      {/* Gap items */}
      {gaps.length > 0 && (
        <div className="space-y-3">
          {gaps.map((gap, i) => {
            const cfg = priorityConfig[gap.priority];
            const gapSize = gap.requiredLevel - gap.currentLevel;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07, duration: 0.35 }}
                className="rounded-xl p-3"
                style={{
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{gap.skill}</span>
                  <div
                    className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                    style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
                  >
                    {cfg.label}
                  </div>
                </div>

                {/* Dual progress bar */}
                <div className="relative overflow-hidden rounded-full" style={{ height: '10px', background: 'rgba(255,255,255,0.05)' }}>
                  {/* Current level */}
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ background: 'rgba(255,255,255,0.18)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${gap.currentLevel}%` }}
                    transition={{ duration: 0.8, delay: 0.2 + i * 0.07 }}
                  />
                  {/* Gap fill */}
                  <motion.div
                    className="absolute inset-y-0 rounded-full opacity-45"
                    style={{ left: `${gap.currentLevel}%`, background: cfg.color, boxShadow: `0 0 6px ${cfg.glow}` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${gapSize}%` }}
                    transition={{ duration: 0.7, delay: 0.4 + i * 0.07 }}
                  />
                  {/* Required marker */}
                  <div
                    className="absolute top-0 h-full w-0.5 rounded-full"
                    style={{ left: `${gap.requiredLevel}%`, background: cfg.color, boxShadow: `0 0 4px ${cfg.color}` }}
                  />
                </div>

                <div className="mt-1.5 flex justify-between text-[10px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
                  <span>Current: {gap.currentLevel}%</span>
                  <div className="flex items-center gap-1" style={{ color: cfg.color }}>
                    <TrendingUp className="h-3 w-3" />
                    <span>Need: {gap.requiredLevel}%</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
