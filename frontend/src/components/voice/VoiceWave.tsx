import { motion } from 'framer-motion';

// ─── Voice Wave ────────────────────────────────────────────────────────────────
interface VoiceWaveProps {
  isActive: boolean;
  /** Number of bars to render. Default 5. */
  bars?: number;
  /** Height multiplier for the tallest bar (px). Default 20. */
  maxHeight?: number;
  color?: string;
  className?: string;
}

const BAR_DELAYS = [0, 0.1, 0.2, 0.1, 0];
const BAR_HEIGHTS = [0.5, 0.75, 1.0, 0.75, 0.5];

export function VoiceWave({
  isActive,
  bars = 5,
  maxHeight = 20,
  color = '#8B5CF6',
  className = '',
}: VoiceWaveProps) {
  const count = Math.min(bars, BAR_DELAYS.length);

  return (
    <div
      className={`flex items-center justify-center gap-[3px] ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <motion.span
          key={i}
          className="rounded-full"
          style={{
            width: 3,
            backgroundColor: color,
            display: 'block',
            transformOrigin: 'center',
          }}
          animate={
            isActive
              ? {
                  height: [
                    maxHeight * BAR_HEIGHTS[i] * 0.3,
                    maxHeight * BAR_HEIGHTS[i],
                    maxHeight * BAR_HEIGHTS[i] * 0.3,
                  ],
                  opacity: [0.5, 1, 0.5],
                }
              : {
                  height: 3,
                  opacity: 0.3,
                }
          }
          transition={
            isActive
              ? {
                  duration: 0.8,
                  repeat: Infinity,
                  delay: BAR_DELAYS[i],
                  ease: 'easeInOut',
                }
              : { duration: 0.3 }
          }
        />
      ))}
    </div>
  );
}
