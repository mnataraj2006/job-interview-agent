import { motion } from 'framer-motion';
import { MessageSquare, Tag, BarChart, Lightbulb } from 'lucide-react';
import { InterviewQuestionCardData } from '@/types/ai.types';

interface InterviewQuestionCardProps {
  data: InterviewQuestionCardData;
}

const difficultyConfig = {
  Easy:   { color: '#34D399', bg: 'rgba(52,211,153,0.12)',  border: 'rgba(52,211,153,0.28)',  glow: 'rgba(52,211,153,0.20)'  },
  Medium: { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.28)',  glow: 'rgba(251,191,36,0.20)'  },
  Hard:   { color: '#FB7185', bg: 'rgba(251,113,133,0.12)', border: 'rgba(251,113,133,0.28)', glow: 'rgba(251,113,133,0.20)' },
};

export function InterviewQuestionCard({ data }: InterviewQuestionCardProps) {
  const { question, category, difficulty, hint } = data;
  const diffCfg = difficulty ? difficultyConfig[difficulty] : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: 'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(13,20,36,0.96) 50%)',
        border: '1px solid rgba(124,58,237,0.28)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), 0 0 40px rgba(124,58,237,0.08)',
      }}
    >
      {/* Decorative top gradient */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.6) 30%, rgba(6,182,212,0.6) 70%, transparent)' }}
      />

      {/* Decorative blob */}
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.5) 0%, transparent 70%)' }}
      />

      {/* Badges */}
      <div className="relative mb-4 flex flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
          style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.30)', color: '#C4B5FD' }}
        >
          <MessageSquare className="h-3 w-3" />
          Interview Question
        </div>

        {category && (
          <div
            className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px]"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.50)' }}
          >
            <Tag className="h-3 w-3" />
            {category}
          </div>
        )}

        {difficulty && diffCfg && (
          <div
            className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold"
            style={{
              background: diffCfg.bg,
              border: `1px solid ${diffCfg.border}`,
              color: diffCfg.color,
              boxShadow: `0 0 8px ${diffCfg.glow}`,
            }}
          >
            <BarChart className="h-3 w-3" />
            {difficulty}
          </div>
        )}
      </div>

      {/* Question text */}
      <p className="relative text-base font-semibold leading-relaxed text-white">
        {question}
      </p>

      {/* Hint */}
      {hint && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.35 }}
          className="mt-4 flex items-start gap-2.5 rounded-xl px-3.5 py-3"
          style={{
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.22)',
          }}
        >
          <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
          <p className="text-xs leading-relaxed text-amber-300/80">{hint}</p>
        </motion.div>
      )}
    </motion.div>
  );
}
