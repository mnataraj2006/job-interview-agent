import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Map, ChevronDown, ChevronUp, CheckCircle2, Circle, BookOpen } from 'lucide-react';
import { RoadmapCardData } from '@/types/ai.types';

interface RoadmapCardProps {
  data: RoadmapCardData;
}

export function RoadmapCard({ data }: RoadmapCardProps) {
  const { title, company, role, totalWeeks, weeks = [] } = data;
  const [expandedWeek, setExpandedWeek] = useState<number | null>(weeks[0]?.week ?? null);

  const completedWeeks = weeks.filter(w => w.completed).length;
  const progress = weeks.length > 0 ? Math.round((completedWeeks / weeks.length) * 100) : 0;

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
      {/* Background accent */}
      <div
        className="pointer-events-none absolute -top-8 -left-8 h-40 w-40 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.4) 0%, transparent 70%)' }}
      />

      {/* Header */}
      <div className="relative mb-5 flex items-start gap-3">
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.25)' }}
        >
          <Map className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-white">{title ?? 'Study Roadmap'}</h3>
          {(role || company) && (
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.40)' }}>
              {role}{role && company && ' @ '}{company}
              {totalWeeks && ` · ${totalWeeks} weeks`}
            </p>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <span className="text-xl font-black text-white">{progress}<span className="text-sm font-normal" style={{ color: 'rgba(255,255,255,0.35)' }}>%</span></span>
          <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.30)' }}>{completedWeeks}/{weeks.length} weeks</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative mb-5 overflow-hidden rounded-full" style={{ height: '4px', background: 'rgba(255,255,255,0.07)' }}>
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            background: 'linear-gradient(90deg, #7C3AED, #06B6D4)',
            boxShadow: '0 0 8px rgba(124,58,237,0.4)',
          }}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        />
      </div>

      {/* Week Timeline */}
      <div className="relative space-y-1">
        {/* Connector line */}
        <div
          className="absolute left-[18px] top-5 bottom-5 w-px"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        />

        {weeks.map((week, i) => (
          <motion.div
            key={week.week}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06, duration: 0.35 }}
          >
            <button
              className="relative flex w-full items-start gap-3 rounded-xl p-3 text-left transition-all duration-200 cursor-pointer"
              onClick={() => setExpandedWeek(expandedWeek === week.week ? null : week.week)}
              style={{ background: expandedWeek === week.week ? 'rgba(255,255,255,0.04)' : 'transparent' }}
              onMouseEnter={e => { if (expandedWeek !== week.week) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.02)'; }}
              onMouseLeave={e => { if (expandedWeek !== week.week) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              {/* Node */}
              <div className="relative z-10 flex-shrink-0 mt-0.5">
                {week.completed ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: i * 0.06 }}>
                    <CheckCircle2
                      className="h-6 w-6"
                      style={{ color: '#34D399', filter: 'drop-shadow(0 0 4px rgba(52,211,153,0.5))' }}
                    />
                  </motion.div>
                ) : (
                  <Circle className="h-6 w-6" style={{ color: 'rgba(255,255,255,0.18)' }} />
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-semibold ${week.completed ? 'text-white/50' : 'text-white'}`}>
                    Week {week.week}: {week.title}
                  </span>
                  {expandedWeek === week.week
                    ? <ChevronUp className="h-4 w-4 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.30)' }} />
                    : <ChevronDown className="h-4 w-4 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.20)' }} />
                  }
                </div>
                <p className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.30)' }}>
                  {week.topics.length} topics
                </p>
              </div>
            </button>

            <AnimatePresence>
              {expandedWeek === week.week && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="ml-9 overflow-hidden"
                >
                  <div className="pb-3 pl-3">
                    <div className="space-y-1.5">
                      {week.topics.map((topic, j) => (
                        <motion.div
                          key={j}
                          initial={{ opacity: 0, x: -4 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: j * 0.04 }}
                          className="flex items-center gap-2 text-xs"
                          style={{ color: 'rgba(255,255,255,0.55)' }}
                        >
                          <span
                            className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                            style={{ background: 'rgba(124,58,237,0.6)' }}
                          />
                          {topic}
                        </motion.div>
                      ))}
                    </div>

                    {week.resources && week.resources.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {week.resources.map((r, j) => (
                          <span
                            key={j}
                            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px]"
                            style={{
                              background: 'rgba(124,58,237,0.12)',
                              border: '1px solid rgba(124,58,237,0.22)',
                              color: '#C4B5FD',
                            }}
                          >
                            <BookOpen className="h-2.5 w-2.5" />
                            {r}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
