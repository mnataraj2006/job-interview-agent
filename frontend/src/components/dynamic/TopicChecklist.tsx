import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Clock, Flame, AlertTriangle } from 'lucide-react';
import { TopicChecklistData, Topic } from '@/types/ai.types';
import { useCareerPilotStore } from '@/store/useCareerPilotStore';

interface TopicChecklistProps {
  data: TopicChecklistData;
}

const priorityConfig = {
  high:   { icon: Flame,         color: '#FB7185', bg: 'rgba(251,113,133,0.12)', border: 'rgba(251,113,133,0.25)', label: 'High' },
  medium: { icon: AlertTriangle, color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',  border: 'rgba(251,191,36,0.25)',  label: 'Medium' },
  low:    { icon: Circle,        color: 'rgba(255,255,255,0.25)', bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.10)', label: 'Low' },
};

function TopicItem({ topic, index }: { topic: Topic; index: number }) {
  const { completeTopic } = useCareerPilotStore();
  const cfg = topic.priority ? priorityConfig[topic.priority] : priorityConfig.low;
  const PriorityIcon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.055, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => completeTopic(topic.id)}
      className="group flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200"
      style={topic.completed ? {
        background: 'rgba(52,211,153,0.06)',
        border: '1px solid rgba(52,211,153,0.18)',
      } : {
        background: 'rgba(255,255,255,0.025)',
        border: '1px solid rgba(255,255,255,0.07)',
      }}
      whileHover={!topic.completed ? { backgroundColor: 'rgba(124,58,237,0.08)' } : {}}
    >
      {/* Checkbox */}
      <AnimatePresence mode="wait">
        {topic.completed ? (
          <motion.div key="checked" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
            <CheckCircle2
              className="h-5 w-5 flex-shrink-0"
              style={{ color: '#34D399', filter: 'drop-shadow(0 0 4px rgba(52,211,153,0.5))' }}
            />
          </motion.div>
        ) : (
          <motion.div key="unchecked" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
            <Circle
              className="h-5 w-5 flex-shrink-0 transition-colors"
              style={{ color: 'rgba(255,255,255,0.18)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label */}
      <span
        className="flex-1 text-sm font-medium transition-colors"
        style={topic.completed
          ? { color: 'rgba(255,255,255,0.30)', textDecoration: 'line-through' }
          : { color: 'rgba(255,255,255,0.80)' }
        }
      >
        {topic.label}
      </span>

      {/* Meta */}
      <div className="flex items-center gap-2">
        {topic.estimatedHours && !topic.completed && (
          <div className="flex items-center gap-1 text-[10px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
            <Clock className="h-3 w-3" />
            <span>{topic.estimatedHours}h</span>
          </div>
        )}
        {topic.priority && !topic.completed && (
          <div
            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium"
            style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
          >
            <PriorityIcon className="h-2.5 w-2.5" />
            <span>{cfg.label}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function TopicChecklist({ data }: TopicChecklistProps) {
  const { topics, targetDate, category } = data;
  const completed = topics.filter(t => t.completed).length;
  const total = topics.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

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
      <div className="relative mb-4 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-white">
            {category ? `${category} Checklist` : 'Study Checklist'}
          </h3>
          {targetDate && (
            <p className="mt-0.5 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
              Target: {targetDate}
            </p>
          )}
        </div>
        <div className="text-right">
          <span className="text-2xl font-black text-white">
            {pct}<span className="text-sm font-normal" style={{ color: 'rgba(255,255,255,0.35)' }}>%</span>
          </span>
          <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.30)' }}>{completed}/{total} done</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative mb-4 overflow-hidden rounded-full" style={{ height: '4px', background: 'rgba(255,255,255,0.07)' }}>
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            background: 'linear-gradient(90deg, #7C3AED, #06B6D4)',
            boxShadow: '0 0 8px rgba(124,58,237,0.4)',
          }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.0, ease: 'easeOut' }}
        />
      </div>

      {/* Items */}
      <div className="space-y-1.5">
        {topics.map((topic, i) => (
          <TopicItem key={topic.id} topic={topic} index={i} />
        ))}
      </div>
    </motion.div>
  );
}
