import { useState, useRef, useEffect, useCallback, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, User, Loader2, AlertCircle,
  ChevronRight, ArrowUp,
} from 'lucide-react';

import { useCareerPilotStore } from '@/store/useCareerPilotStore';
import { useChat } from '@/hooks/useChat';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { DynamicRenderer } from '@/components/renderer/DynamicRenderer';
import { ChatMessage } from '@/types/ai.types';
import { AppLayout } from '@/components/layout/AppLayout';
import { chatApi } from '@/services/chatApi';
import { VoiceButton } from '@/components/voice/VoiceButton';
import { TranscriptPreview } from '@/components/voice/TranscriptPreview';
import { PermissionDialog } from '@/components/voice/PermissionDialog';

// ─── Suggested Prompts ─────────────────────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  { text: "I have a Cognizant interview in 10 days", category: "Interview" },
  { text: "What topics should I study for TCS NQT?", category: "Study Plan" },
  { text: "Create a 30-day roadmap for Amazon SDE", category: "Roadmap" },
  { text: "Analyze my skill gap for Google SWE role", category: "Analysis" },
];

// ─── Typing Indicator ──────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.25 }}
      className="flex items-end gap-3"
    >
      {/* AI Avatar */}
      <div
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl shadow-glow-violet"
        style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)' }}
      >
        <Sparkles className="h-4 w-4 text-white" />
      </div>

      {/* Dots */}
      <div
        className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm px-4 py-3"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-2 w-2 rounded-full"
            style={{ background: '#8B5CF6' }}
            animate={{ scale: [0.6, 1, 0.6], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// ─── Message Bubble ────────────────────────────────────────────────────────────
function MessageBubble({ message, index }: { message: ChatMessage; index: number }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay: Math.min(index * 0.03, 0.15) }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        {isUser ? (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              background: 'rgba(124,58,237,0.25)',
              border: '1px solid rgba(124,58,237,0.35)',
            }}
          >
            <User className="h-4 w-4" style={{ color: '#A78BFA' }} />
          </div>
        ) : (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
              boxShadow: '0 0 16px rgba(124,58,237,0.30)',
            }}
          >
            <Sparkles className="h-4 w-4 text-white" />
          </div>
        )}
      </div>

      <div className={`max-w-[78%] flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Bubble */}
        <div
          className="rounded-2xl px-4 py-3 text-sm leading-relaxed"
          style={isUser ? {
            background: 'linear-gradient(135deg, rgba(124,58,237,0.30) 0%, rgba(109,40,217,0.25) 100%)',
            border: '1px solid rgba(124,58,237,0.35)',
            color: 'rgba(255,255,255,0.90)',
            borderTopRightRadius: '4px',
          } : {
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)',
            color: 'rgba(255,255,255,0.82)',
            borderTopLeftRadius: '4px',
          }}
        >
          {message.content}
        </div>

        {/* Dynamic UI Components */}
        {message.ui && message.ui.length > 0 && (
          <div className="w-full max-w-xl">
            <DynamicRenderer
              response={{ message: message.content, ui: message.ui }}
              messageId={message.id}
            />
          </div>
        )}

        {/* Timestamp */}
        <span className="text-[10px] px-1" style={{ color: 'rgba(255,255,255,0.20)' }}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({
  onPromptClick,
}: {
  onPromptClick: (text: string) => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg text-center"
      >
        {/* Animated logo */}
        <div className="relative mx-auto mb-8 flex h-24 w-24 items-center justify-center">
          {/* Outer glow ring */}
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.30) 0%, transparent 70%)' }}
          />
          {/* Orbiting dot */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0"
          >
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 h-2.5 w-2.5 rounded-full"
              style={{ background: 'linear-gradient(135deg, #7C3AED, #06B6D4)', boxShadow: '0 0 8px rgba(6,182,212,0.6)' }}
            />
          </motion.div>
          {/* Center icon */}
          <div
            className="relative flex h-16 w-16 items-center justify-center rounded-2xl"
            style={{
              background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
              boxShadow: '0 0 40px rgba(124,58,237,0.40), 0 0 80px rgba(124,58,237,0.15)',
            }}
          >
            <Sparkles className="h-8 w-8 text-white" />
          </div>
        </div>

        <h2 className="mb-2 text-2xl font-black text-white tracking-tight">
          Welcome to CareerPilot AI
        </h2>
        <p className="mb-8 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Your personal interview coach. Ask about your upcoming interview, get a roadmap, or practice mock questions.
        </p>

        {/* Prompt cards */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SUGGESTED_PROMPTS.map(({ text, category }, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onPromptClick(text)}
              className="group flex items-start justify-between rounded-xl p-3.5 text-left transition-all duration-200 cursor-pointer"
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(124,58,237,0.08)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(124,58,237,0.30)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.03)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)';
              }}
            >
              <div className="flex-1 text-left">
                <span
                  className="mb-1 inline-block rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest"
                  style={{ background: 'rgba(124,58,237,0.20)', color: '#A78BFA' }}
                >
                  {category}
                </span>
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>
                  {text}
                </p>
              </div>
              <ChevronRight className="ml-2 mt-1 h-4 w-4 flex-shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'rgba(255,255,255,0.20)' }} />
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Chat Page ─────────────────────────────────────────────────────────────────
export function ChatPage() {
  const [inputValue, setInputValue] = useState('');
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { messages, activeSessionId, setMessages, clearMessages } = useCareerPilotStore();
  const { sendMessage, isStreaming, error, clearError } = useChat();

  // ── Voice ─────────────────────────────────────────────────────────────────────
  const {
    isListening,
    isSupported: voiceSupported,
    transcript,
    interimTranscript,
    voiceState,
    error: voiceError,
    startListening,
    stopListening,
    resetTranscript,
    clearError: clearVoiceError,
  } = useSpeechRecognition();

  // ── Inject transcript into input when recognition finalises ─────────────────
  useEffect(() => {
    if (transcript && !isListening) {
      setInputValue(transcript);
      resetTranscript();
      inputRef.current?.focus();
    }
  }, [transcript, isListening, resetTranscript]);

  // ── Live interim transcript also populates the input ─────────────────────────
  useEffect(() => {
    if (interimTranscript && isListening) {
      setInputValue(interimTranscript);
    }
  }, [interimTranscript, isListening]);

  // ── Show permission/error dialog ─────────────────────────────────────────────
  useEffect(() => {
    if (voiceError && (voiceError.code === 'not-allowed' || voiceState === 'error')) {
      setShowPermissionDialog(true);
    } else {
      setShowPermissionDialog(false);
    }
  }, [voiceError, voiceState]);

  // ── Dismiss voice dialog ──────────────────────────────────────────────────────
  const handleVoiceDialogDismiss = useCallback(() => {
    setShowPermissionDialog(false);
    clearVoiceError();
  }, [clearVoiceError]);

  // ── Retry voice ───────────────────────────────────────────────────────────────
  const handleVoiceRetry = useCallback(() => {
    setShowPermissionDialog(false);
    clearVoiceError();
    startListening();
  }, [clearVoiceError, startListening]);

  // ── Load session messages when activeSessionId changes ───────────────────────
  useEffect(() => {
    console.log("[CareerPilot] ChatPage activeSessionId changed:", activeSessionId);
    if (activeSessionId) {
      chatApi.getSession(activeSessionId)
        .then(sessionDetail => {
          console.log("[CareerPilot] Fetched session detail successfully:", sessionDetail);
          const loadedMessages = (sessionDetail.messages || []).map((m: any, idx: number) => ({
            ...m,
            id: m.id || m._id || `msg-${idx}-${Date.now()}`,
          }));
          console.log("[CareerPilot] Setting formatted messages:", loadedMessages);
          setMessages(loadedMessages);
        })
        .catch(err => {
          console.error("[CareerPilot] Failed to load session messages:", err);
        });
    } else {
      console.log("[CareerPilot] No active session, clearing messages");
      clearMessages();
    }
  }, [activeSessionId, setMessages, clearMessages]);

  // ── Auto-scroll ───────────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  // ── Auto-resize textarea ──────────────────────────────────────────────────────
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }, [inputValue]);

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    const text = inputValue.trim();
    if (!text || isStreaming) return;
    // Stop any active voice session before sending
    if (isListening) stopListening();
    setInputValue('');
    resetTranscript();
    await sendMessage(text, activeSessionId ?? undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = inputValue.trim().length > 0 && !isStreaming;

  // ── Computed border color for listening glow ──────────────────────────────────
  const inputBorderColor = isListening
    ? 'rgba(124,58,237,0.60)'
    : canSend
    ? 'rgba(124,58,237,0.45)'
    : 'rgba(255,255,255,0.08)';

  const inputBoxShadow = isListening
    ? '0 0 0 3px rgba(124,58,237,0.15), 0 0 20px rgba(124,58,237,0.10)'
    : 'none';

  return (
    <AppLayout showSessions>
      {/* Screen-reader live region for voice state announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {isListening ? 'Microphone is listening. Speak now.' : ''}
      </div>

      {/* ── Permission / Error Dialog ───────────────────────────────────────── */}
      <PermissionDialog
        isOpen={showPermissionDialog}
        error={voiceError}
        onRetry={handleVoiceRetry}
        onDismiss={handleVoiceDialogDismiss}
      />

      <div className="flex flex-1 flex-col overflow-hidden" style={{ background: '#030712' }}>
        {/* ── Top Header ─────────────────────────────────────────────────────── */}
        <header
          className="flex items-center justify-between px-6 py-3 flex-shrink-0"
          style={{
            background: 'rgba(3,7,18,0.80)',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-sm font-semibold text-white">CareerPilot AI</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <motion.div
                  animate={
                    isListening
                      ? { scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }
                      : isStreaming
                      ? { scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={{
                    duration: isListening ? 0.8 : 1,
                    repeat: isListening || isStreaming ? Infinity : 0,
                  }}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    background: isListening ? '#8B5CF6' : isStreaming ? '#F59E0B' : '#10B981',
                  }}
                />
                <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {isListening ? 'Listening…' : isStreaming ? 'Thinking...' : 'Ready to help'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: model pill */}
          <div
            className="hidden sm:flex items-center gap-1.5 rounded-lg px-2.5 py-1"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.35)' }}>
              Gemini
            </span>
          </div>
        </header>

        {/* ── Messages Area ──────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          {messages.length === 0 ? (
            <EmptyState onPromptClick={(text) => { setInputValue(text); inputRef.current?.focus(); }} />
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              <AnimatePresence initial={false}>
                {messages.map((message, idx) => (
                  <MessageBubble key={message.id} message={message} index={idx} />
                ))}
              </AnimatePresence>

              {/* Typing indicator */}
              <AnimatePresence>
                {isStreaming && <TypingIndicator />}
              </AnimatePresence>

              {/* Chat error banner */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center gap-3 rounded-xl px-4 py-3"
                    style={{
                      background: 'rgba(244,63,94,0.10)',
                      border: '1px solid rgba(244,63,94,0.25)',
                    }}
                  >
                    <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-400" />
                    <span className="flex-1 text-sm text-rose-300">{error}</span>
                    <button
                      onClick={clearError}
                      className="text-xs hover:text-rose-300 transition-colors"
                      style={{ color: 'rgba(251,113,133,0.60)' }}
                    >
                      Dismiss
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ── Input Area ─────────────────────────────────────────────────────── */}
        <div
          className="flex-shrink-0 px-4 py-4 md:px-8"
          style={{
            background: 'rgba(3,7,18,0.85)',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            {/* Input box with voice glow */}
            <motion.div
              animate={{ borderColor: inputBorderColor }}
              transition={{ duration: 0.25 }}
              className="relative flex items-end gap-3 rounded-2xl p-3"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: `1px solid ${inputBorderColor}`,
                backdropFilter: 'blur(20px)',
                boxShadow: inputBoxShadow,
                transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
              }}
            >
              {/* Floating transcript preview above the input box */}
              <TranscriptPreview
                finalTranscript={transcript}
                interimTranscript={interimTranscript}
                isVisible={isListening}
              />

              {/* Textarea */}
              <textarea
                ref={inputRef}
                id="chat-input"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isListening
                    ? 'Listening… speak now'
                    : 'Ask about your interview, roadmap, or practice questions...'
                }
                rows={1}
                disabled={isStreaming}
                aria-label="Chat message input"
                className="flex-1 resize-none bg-transparent text-sm outline-none"
                style={{
                  maxHeight: '120px',
                  color: 'rgba(255,255,255,0.85)',
                  caretColor: '#8B5CF6',
                  lineHeight: '1.6',
                }}
              />

              {/* Action buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* ── Voice Button ── */}
                <VoiceButton
                  voiceState={voiceState}
                  isSupported={voiceSupported}
                  isListening={isListening}
                  interimTranscript={interimTranscript}
                  onToggle={startListening}
                />

                {/* Send button */}
                <motion.button
                  type="submit"
                  disabled={!canSend}
                  whileHover={canSend ? { scale: 1.05 } : {}}
                  whileTap={canSend ? { scale: 0.95 } : {}}
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl transition-all duration-200 disabled:cursor-not-allowed"
                  style={canSend ? {
                    background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                    boxShadow: '0 4px 16px rgba(124,58,237,0.40)',
                  } : {
                    background: 'rgba(255,255,255,0.06)',
                    opacity: 0.4,
                  }}
                  aria-label="Send message"
                >
                  {isStreaming
                    ? <Loader2 className="h-4 w-4 animate-spin text-white" />
                    : <ArrowUp className="h-4 w-4 text-white" />
                  }
                </motion.button>
              </div>
            </motion.div>

            {/* Hint row */}
            <p className="mt-2 text-center text-[10px]" style={{ color: 'rgba(255,255,255,0.18)' }}>
              Press{' '}
              <kbd className="rounded-md px-1.5 py-0.5 font-mono text-[9px]" style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.35)' }}>
                Enter
              </kbd>
              {' '}to send ·{' '}
              <kbd className="rounded-md px-1.5 py-0.5 font-mono text-[9px]" style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.35)' }}>
                Shift+Enter
              </kbd>
              {' '}new line ·{' '}
              <kbd className="rounded-md px-1.5 py-0.5 font-mono text-[9px]" style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.35)' }}>
                Ctrl+Shift+M
              </kbd>
              {' '}voice
            </p>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
