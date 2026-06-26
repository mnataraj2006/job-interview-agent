import { useCallback, useEffect, useRef } from 'react';
import { useVoiceStore } from '@/store/useVoiceStore';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  requestMicrophoneAccess,
} from '@/services/speechDetection';
import type {
  UseSpeechRecognitionReturn,
  SpeechRecognitionInstance,
  SpeechRecognitionEvent,
  SpeechRecognitionErrorEvent,
  SpeechError,
  SpeechErrorCode,
  VoiceState,
} from '@/types/speech';

// ─── Error code → user-friendly message ───────────────────────────────────────
const ERROR_MESSAGES: Record<SpeechErrorCode, string> = {
  'no-speech': 'No speech detected. Please try speaking again.',
  'audio-capture': 'Microphone not found. Check your audio devices.',
  'not-allowed': 'Microphone permission denied. Please allow access and retry.',
  'network': 'Network error during recognition. Check your connection.',
  'aborted': 'Voice input was cancelled.',
  'service-not-allowed': 'Speech service is not allowed. Try a different browser.',
  'bad-grammar': 'Speech grammar error. Please try again.',
  'language-not-supported': 'Selected language is not supported.',
  'unknown': 'An unknown voice error occurred. Please try again.',
};

function buildSpeechError(code: string): SpeechError {
  const safeCode = (Object.keys(ERROR_MESSAGES).includes(code)
    ? code
    : 'unknown') as SpeechErrorCode;
  return { code: safeCode, message: ERROR_MESSAGES[safeCode] };
}

// ─── Hook ──────────────────────────────────────────────────────────────────────
export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const {
    isListening,
    transcript,
    interimTranscript,
    permission,
    error,
    language,
    confidence,
    voiceState,
    setListening,
    setTranscript,
    setInterimTranscript,
    setPermission,
    setError,
    setLanguage,
    setConfidence,
    setVoiceState,
  } = useVoiceStore();

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isListeningRef = useRef(false);
  const voiceStateRef = useRef<VoiceState>('idle');

  // Keep refs in sync so event handlers always see fresh value
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, []);

  // ── Stop ────────────────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setListening(false);
    setVoiceState('idle');
  }, [setListening, setVoiceState]);

  // ── Start ────────────────────────────────────────────────────────────────────
  const startListening = useCallback(async (): Promise<void> => {
    // Toggle off if already listening
    if (isListeningRef.current) {
      stopListening();
      return;
    }

    if (!isSpeechRecognitionSupported) {
      setVoiceState('unsupported');
      return;
    }

    // Request microphone permission
    setVoiceState('requesting');
    const granted = await requestMicrophoneAccess();
    if (!granted) {
      setPermission('denied');
      setVoiceState('error');
      setError(buildSpeechError('not-allowed'));
      return;
    }
    setPermission('granted');

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setVoiceState('unsupported');
      return;
    }

    // Create instance
    const recognition = new SpeechRecognitionCtor();
    recognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    // ── Event handlers ─────────────────────────────────────────────────────────

    recognition.onstart = () => {
      setListening(true);
      setVoiceState('listening');
      setError(null);
      setInterimTranscript('');

      // Silence timeout — stop after 10 s of continuous listening
      silenceTimerRef.current = setTimeout(() => {
        if (isListeningRef.current) {
          recognition.stop();
        }
      }, 10_000);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          final += text;
          setConfidence(result[0].confidence);
        } else {
          interim += text;
        }
      }

      if (final) {
        setTranscript(final.trim());
        setInterimTranscript('');
      } else {
        setInterimTranscript(interim.trim());
      }
    };

    recognition.onspeechend = () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const code = event.error;
      // 'aborted' is not a real error — it's our own stop call
      if (code === 'aborted') return;

      setError(buildSpeechError(code));
      setVoiceState('error');
      setListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      setListening(false);
      setInterimTranscript('');

      // Only transition to idle if we didn't error
      if (voiceStateRef.current === 'listening') {
        setVoiceState('idle');
      }
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to start recognition';
      setError({ code: 'unknown', message: msg });
      setVoiceState('error');
      setListening(false);
    }
  }, [
    language,
    stopListening,
    setListening,
    setVoiceState,
    setError,
    setPermission,
    setTranscript,
    setInterimTranscript,
    setConfidence,
  ]);

  // ── Reset ────────────────────────────────────────────────────────────────────
  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setConfidence(0);
  }, [setTranscript, setInterimTranscript, setConfidence]);

  const clearError = useCallback(() => {
    setError(null);
    if (voiceState === 'error') setVoiceState('idle');
  }, [setError, setVoiceState, voiceState]);

  return {
    isListening,
    isSupported: isSpeechRecognitionSupported,
    transcript,
    interimTranscript,
    finalTranscript: transcript,
    permission,
    error,
    language,
    confidence,
    voiceState,
    startListening,
    stopListening,
    resetTranscript,
    setLanguage,
    clearError,
  };
}
