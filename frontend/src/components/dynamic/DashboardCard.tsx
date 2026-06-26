import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, BarChart2 } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';
import { DashboardCardData } from '@/types/ai.types';

interface DashboardCardProps {
  data: DashboardCardData;
}

const trendConfig = {
  up:     { icon: TrendingUp,   color: '#34D399', label: 'Improving' },
  down:   { icon: TrendingDown, color: '#FB7185', label: 'Needs work' },
  stable: { icon: Minus,        color: '#FBBF24', label: 'Stable' },
};

function getProgressConfig(progress: number) {
  if (progress >= 70) return { color: '#34D399', glow: 'rgba(52,211,153,0.30)', gradFrom: '#34D399', gradTo: '#06B6D4' };
  if (progress >= 40) return { color: '#FBBF24', glow: 'rgba(251,191,36,0.30)',  gradFrom: '#FBBF24', gradTo: '#F59E0B' };
  return { color: '#FB7185', glow: 'rgba(251,113,133,0.30)', gradFrom: '#FB7185', gradTo: '#F43F5E' };
}

export function DashboardCard({ data }: DashboardCardProps) {
  const { title, progress, description, trend } = data;
  const cfg = getProgressConfig(progress);
  const chartData = [{ name: title, value: progress, fill: cfg.color }];
  const TrendIcon = trend ? trendConfig[trend].icon : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2 }}
      className="relative overflow-hidden rounded-2xl p-5 transition-shadow duration-300"
      style={{
        background: 'linear-gradient(135deg, rgba(13,20,36,0.97) 0%, rgba(10,15,30,0.95) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Glow accent */}
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-20"
        style={{ background: `radial-gradient(circle, ${cfg.glow} 0%, transparent 70%)` }}
      />

      <div className="relative flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background: `${cfg.glow.replace('0.30', '0.15')}`,
              border: `1px solid ${cfg.color}30`,
            }}
          >
            <BarChart2 className="h-5 w-5" style={{ color: cfg.color }} />
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.40)' }}>Topic</p>
            <h3 className="text-base font-semibold text-white">{title}</h3>
          </div>
        </div>

        {/* Radial mini chart */}
        <div className="h-16 w-16">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%" cy="50%"
              innerRadius="60%" outerRadius="100%"
              data={chartData}
              startAngle={90} endAngle={-270}
            >
              <RadialBar
                dataKey="value"
                background={{ fill: 'rgba(255,255,255,0.05)' }}
                cornerRadius={8}
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>
          <span>Progress</span>
          <span className="font-bold" style={{ color: cfg.color }}>{progress}%</span>
        </div>
        <div className="overflow-hidden rounded-full" style={{ height: '5px', background: 'rgba(255,255,255,0.07)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${cfg.gradFrom}, ${cfg.gradTo})`,
              boxShadow: `0 0 6px ${cfg.glow}`,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.25 }}
          />
        </div>
      </div>

      {/* Description & Trend */}
      <div className="relative mt-3 flex items-center justify-between">
        {description && (
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{description}</p>
        )}
        {trend && TrendIcon && (
          <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: trendConfig[trend].color }}>
            <TrendIcon className="h-3 w-3" />
            <span>{trendConfig[trend].label}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
