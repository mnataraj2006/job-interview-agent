import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThumbsUp, ThumbsDown, ChevronDown, ChevronUp, Star, BookOpen } from 'lucide-react';
import { FeedbackCardData } from '@/types/ai.types';

interface FeedbackCardProps {
  data: FeedbackCardData;
}

function getScoreStyle(score: number) {
  if (score >= 70) return { color: '#34D399', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.30)', glow: 'rgba(52,211,153,0.25)' };
  if (score >= 50) return { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.30)', glow: 'rgba(251,191,36,0.25)' };
  return { color: '#FB7185', bg: 'rgba(251,113,133,0.12)', border: 'rgba(251,113,133,0.30)', glow: 'rgba(251,113,133,0.25)' };
}

function ScoreBadge({ score }: { score: number }) {
  const style = getScoreStyle(score);
  return (
    <div
      className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl text-2xl font-black"
      style={{
        background: style.bg,
        border: `2px solid ${style.border}`,
        color: style.color,
        boxShadow: `0 0 20px ${style.glow}`,
      }}
    >
      {score}
    </div>
  );
}

export function FeedbackCard({ data }: FeedbackCardProps) {
  const { score, strengths, weaknesses, modelAnswer, questionText } = data;
  const [showModel, setShowModel] = useState(false);
  const scoreStyle = getScoreStyle(score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: 'linear-gradient(135deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Glow top-right */}
      <div
        className="pointer-events-none absolute -top-6 -right-6 h-32 w-32 rounded-full opacity-15"
        style={{ background: `radial-gradient(circle, ${scoreStyle.color} 0%, transparent 70%)` }}
      />

      {/* Header */}
      <div className="relative flex items-start gap-4">
        <ScoreBadge score={score} />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Star className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.40)' }}>
              AI Feedback
            </span>
          </div>
          {questionText && (
            <p className="mt-1 text-sm leading-relaxed line-clamp-2" style={{ color: 'rgba(255,255,255,0.70)' }}>{questionText}</p>
          )}
          {/* Score bar */}
          <div className="mt-2.5 flex gap-1">
            {Array.from({ length: 5 }).map((_, i) => {
              const filled = i < Math.round(score / 20);
              return (
                <motion.div
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{ background: filled ? scoreStyle.color : 'rgba(255,255,255,0.08)' }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Strengths */}
      {strengths.length > 0 && (
        <motion.div
          className="mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.20 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <ThumbsUp className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Strengths</span>
          </div>
          <ul className="space-y-1.5">
            {strengths.map((s, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.05 }}
                className="flex items-start gap-2.5 text-xs leading-relaxed"
                style={{ color: 'rgba(255,255,255,0.65)' }}
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full"
                  style={{ background: '#34D399', boxShadow: '0 0 4px rgba(52,211,153,0.5)' }}
                />
                {s}
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Weaknesses */}
      {weaknesses.length > 0 && (
        <motion.div
          className="mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.30 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <ThumbsDown className="h-3.5 w-3.5 text-rose-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-rose-400">Improve</span>
          </div>
          <ul className="space-y-1.5">
            {weaknesses.map((w, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.05 }}
                className="flex items-start gap-2.5 text-xs leading-relaxed"
                style={{ color: 'rgba(255,255,255,0.65)' }}
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full"
                  style={{ background: '#FB7185', boxShadow: '0 0 4px rgba(251,113,133,0.5)' }}
                />
                {w}
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Model Answer */}
      {modelAnswer && (
        <div className="mt-4 border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
          <button
            onClick={() => setShowModel(v => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold transition-colors cursor-pointer"
            style={{ color: '#A78BFA' }}
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5" />
              <span>View Model Answer</span>
            </div>
            {showModel
              ? <ChevronUp className="h-3.5 w-3.5" />
              : <ChevronDown className="h-3.5 w-3.5" />
            }
          </button>

          <AnimatePresence>
            {showModel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="overflow-hidden"
              >
                <div
                  className="mt-3 rounded-xl p-4 text-xs leading-relaxed"
                  style={{
                    background: 'rgba(124,58,237,0.08)',
                    border: '1px solid rgba(124,58,237,0.20)',
                    color: 'rgba(255,255,255,0.68)',
                  }}
                >
                  {modelAnswer}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
