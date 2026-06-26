import { useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Loader2, WifiOff } from 'lucide-react';
import type { VoiceState } from '@/types/speech';
import { VoiceWave } from './VoiceWave';

// ─── Tooltip ───────────────────────────────────────────────────────────────────
function Tooltip({ label, visible }: { label: string; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium z-30"
          style={{
            background: 'rgba(13,20,36,0.95)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.50)',
          }}
        >
          {label}
          {/* Arrow */}
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45"
            style={{
              background: 'rgba(13,20,36,0.95)',
              borderRight: '1px solid rgba(255,255,255,0.12)',
              borderBottom: '1px solid rgba(255,255,255,0.12)',
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── State → Visual Config Map ─────────────────────────────────────────────────
interface StateConfig {
  tooltip: string;
  ariaLabel: string;
  iconColor: string;
  bgStyle: React.CSSProperties;
  showWave: boolean;
  showPulse: boolean;
}

function getStateConfig(voiceState: VoiceState, isSupported: boolean): StateConfig {
  if (!isSupported) {
    return {
      tooltip: 'Voice input not supported in this browser',
      ariaLabel: 'Voice input unavailable',
      iconColor: 'rgba(255,255,255,0.15)',
      bgStyle: { background: 'transparent', opacity: 0.4 },
      showWave: false,
      showPulse: false,
    };
  }

  switch (voiceState) {
    case 'requesting':
      return {
        tooltip: 'Requesting microphone…',
        ariaLabel: 'Requesting microphone permission',
        iconColor: '#F59E0B',
        bgStyle: {
          background: 'rgba(245,158,11,0.12)',
          border: '1px solid rgba(245,158,11,0.25)',
        },
        showWave: false,
        showPulse: true,
      };

    case 'listening':
      return {
        tooltip: 'Listening… Click to stop',
        ariaLabel: 'Stop voice input',
        iconColor: '#8B5CF6',
        bgStyle: {
          background: 'rgba(124,58,237,0.18)',
          border: '1px solid rgba(124,58,237,0.40)',
          boxShadow: '0 0 20px rgba(124,58,237,0.30)',
        },
        showWave: true,
        showPulse: true,
      };

    case 'error':
      return {
        tooltip: 'Voice error — click to retry',
        ariaLabel: 'Retry voice input',
        iconColor: '#F43F5E',
        bgStyle: {
          background: 'rgba(244,63,94,0.12)',
          border: '1px solid rgba(244,63,94,0.25)',
        },
        showWave: false,
        showPulse: false,
      };

    case 'unsupported':
      return {
        tooltip: 'Voice input not supported in this browser',
        ariaLabel: 'Voice input unavailable',
        iconColor: 'rgba(255,255,255,0.15)',
        bgStyle: { background: 'transparent', opacity: 0.4 },
        showWave: false,
        showPulse: false,
      };

    default:
      return {
        tooltip: 'Voice input (Ctrl+Shift+M)',
        ariaLabel: 'Start voice input',
        iconColor: 'rgba(255,255,255,0.35)',
        bgStyle: { background: 'transparent' },
        showWave: false,
        showPulse: false,
      };
  }
}

// ─── Icon ──────────────────────────────────────────────────────────────────────
function StateIcon({
  voiceState,
  isSupported,
  color,
}: {
  voiceState: VoiceState;
  isSupported: boolean;
  color: string;
}) {
  const cls = 'h-4 w-4';

  if (!isSupported || voiceState === 'unsupported') {
    return <MicOff className={cls} style={{ color }} />;
  }
  if (voiceState === 'requesting') {
    return <Loader2 className={`${cls} animate-spin`} style={{ color }} />;
  }
  if (voiceState === 'error') {
    return <WifiOff className={cls} style={{ color }} />;
  }
  return <Mic className={cls} style={{ color }} />;
}

// ─── VoiceButton ──────────────────────────────────────────────────────────────
export interface VoiceButtonProps {
  voiceState: VoiceState;
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  onToggle: () => void;
  /** Show/hide the tooltip (hover state controlled by parent or self) */
  className?: string;
}

export function VoiceButton({
  voiceState,
  isSupported,
  isListening,
  onToggle,
  className = '',
}: VoiceButtonProps) {
  const config = getStateConfig(voiceState, isSupported);
  const isDisabled = !isSupported || voiceState === 'unsupported';
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Show tooltip on hover via ref (avoids state re-render)
  const tooltipRef = useRef<HTMLDivElement>(null);

  const showTooltip = useCallback(() => {
    if (tooltipRef.current) tooltipRef.current.style.display = 'block';
  }, []);
  const hideTooltip = useCallback(() => {
    if (tooltipRef.current) tooltipRef.current.style.display = 'none';
  }, []);

  // Keyboard shortcut: Ctrl + Shift + M
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'M') {
        e.preventDefault();
        if (!isDisabled) {
          onToggle();
          buttonRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isDisabled, onToggle]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Outer glow ring — only when listening */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0.4, 0.7, 0.4], scale: [1, 1.3, 1] }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-xl pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(124,58,237,0.25) 0%, transparent 70%)',
            }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Button */}
      <motion.button
        ref={buttonRef}
        id="voice-input-button"
        type="button"
        disabled={isDisabled}
        onClick={onToggle}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        aria-label={config.ariaLabel}
        aria-pressed={isListening}
        aria-live="polite"
        whileHover={!isDisabled ? { scale: 1.08 } : {}}
        whileTap={!isDisabled ? { scale: 0.93 } : {}}
        animate={
          config.showPulse && isListening
            ? { scale: [1, 1.05, 1] }
            : { scale: 1 }
        }
        transition={
          config.showPulse && isListening
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.15 }
        }
        className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 disabled:cursor-not-allowed overflow-visible"
        style={config.bgStyle}
      >
        {/* Listening: replace icon with wave */}
        {config.showWave ? (
          <VoiceWave isActive maxHeight={14} bars={5} color={config.iconColor} />
        ) : (
          <StateIcon
            voiceState={voiceState}
            isSupported={isSupported}
            color={config.iconColor}
          />
        )}
      </motion.button>

      {/* Tooltip */}
      <div ref={tooltipRef} style={{ display: 'none' }} className="pointer-events-none">
        <Tooltip label={config.tooltip} visible />
      </div>
    </div>
  );
}
