import { AnimatePresence, motion } from 'framer-motion';

// ─── Transcript Preview ────────────────────────────────────────────────────────
interface TranscriptPreviewProps {
  finalTranscript: string;
  interimTranscript: string;
  isVisible: boolean;
}

export function TranscriptPreview({
  finalTranscript,
  interimTranscript,
  isVisible,
}: TranscriptPreviewProps) {
  const hasContent = Boolean(finalTranscript || interimTranscript);

  return (
    <AnimatePresence>
      {isVisible && hasContent && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-full left-0 right-0 mb-2 mx-3 rounded-xl px-4 py-3 z-20"
          style={{
            background: 'rgba(124,58,237,0.08)',
            border: '1px solid rgba(124,58,237,0.25)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.70)' }}>
            {finalTranscript && (
              <span style={{ color: 'rgba(255,255,255,0.90)' }}>{finalTranscript} </span>
            )}
            {interimTranscript && (
              <span style={{ color: 'rgba(167,139,250,0.75)' }}>{interimTranscript}</span>
            )}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
