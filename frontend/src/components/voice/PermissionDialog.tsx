import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, X } from 'lucide-react';
import type { SpeechError } from '@/types/speech';

// ─── Permission Dialog ─────────────────────────────────────────────────────────
interface PermissionDialogProps {
  isOpen: boolean;
  error: SpeechError | null;
  onRetry: () => void;
  onDismiss: () => void;
}

export function PermissionDialog({
  isOpen,
  error,
  onRetry,
  onDismiss,
}: PermissionDialogProps) {
  const isDenied = error?.code === 'not-allowed';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.60)', backdropFilter: 'blur(4px)' }}
            onClick={onDismiss}
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="permission-dialog-title"
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="pointer-events-auto w-full max-w-sm rounded-2xl p-6"
              style={{
                background: 'rgba(13,20,36,0.95)',
                border: '1px solid rgba(124,58,237,0.30)',
                backdropFilter: 'blur(24px)',
                boxShadow: '0 24px 80px rgba(0,0,0,0.60), 0 0 40px rgba(124,58,237,0.15)',
              }}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  {/* Icon */}
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={
                      isDenied
                        ? {
                            background: 'rgba(244,63,94,0.15)',
                            border: '1px solid rgba(244,63,94,0.30)',
                          }
                        : {
                            background: 'rgba(124,58,237,0.15)',
                            border: '1px solid rgba(124,58,237,0.30)',
                          }
                    }
                  >
                    {isDenied ? (
                      <MicOff className="h-6 w-6 text-rose-400" />
                    ) : (
                      <Mic className="h-6 w-6" style={{ color: '#A78BFA' }} />
                    )}
                  </div>

                  <div>
                    <h2
                      id="permission-dialog-title"
                      className="text-base font-semibold text-white"
                    >
                      {isDenied ? 'Microphone Blocked' : 'Voice Input Error'}
                    </h2>
                    <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.40)' }}>
                      {isDenied ? 'Permission denied by browser' : 'Something went wrong'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={onDismiss}
                  aria-label="Dismiss dialog"
                  className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.color =
                      'rgba(255,255,255,0.70)')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.color =
                      'rgba(255,255,255,0.35)')
                  }
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Body */}
              <p className="text-sm mb-5 leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>
                {error?.message ??
                  'An unexpected error occurred with the voice input system.'}
              </p>

              {isDenied && (
                <div
                  className="mb-5 rounded-xl px-4 py-3 text-xs leading-relaxed"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: 'rgba(255,255,255,0.50)',
                  }}
                >
                  To fix this, click the <strong className="text-white/70">lock icon</strong> in
                  your browser address bar → <strong className="text-white/70">Site Settings</strong> → set
                  Microphone to <strong className="text-white/70">Allow</strong>, then reload the page.
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={onDismiss}
                  className="flex-1 rounded-xl py-2.5 text-sm font-medium transition-all duration-200"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.10)',
                    color: 'rgba(255,255,255,0.55)',
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.background =
                      'rgba(255,255,255,0.09)')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.background =
                      'rgba(255,255,255,0.06)')
                  }
                >
                  Dismiss
                </button>

                {!isDenied && (
                  <button
                    onClick={onRetry}
                    className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition-all duration-200"
                    style={{
                      background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                      boxShadow: '0 4px 16px rgba(124,58,237,0.35)',
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLButtonElement).style.boxShadow =
                        '0 6px 24px rgba(124,58,237,0.50)')
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLButtonElement).style.boxShadow =
                        '0 4px 16px rgba(124,58,237,0.35)')
                    }
                  >
                    Try Again
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
