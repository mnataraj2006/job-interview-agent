import { create } from 'zustand';
import type { VoiceStore, MicPermission, SpeechError, VoiceState } from '@/types/speech';

// ─── Initial State ─────────────────────────────────────────────────────────────
const initialVoiceState = {
  isListening: false,
  transcript: '',
  interimTranscript: '',
  permission: 'idle' as MicPermission,
  error: null as SpeechError | null,
  language: 'en-US',
  confidence: 0,
  voiceState: 'idle' as VoiceState,
};

// ─── Voice Store ───────────────────────────────────────────────────────────────
export const useVoiceStore = create<VoiceStore>((set) => ({
  ...initialVoiceState,

  setListening: (val) => set({ isListening: val }),
  setTranscript: (val) => set({ transcript: val }),
  setInterimTranscript: (val) => set({ interimTranscript: val }),
  setPermission: (val) => set({ permission: val }),
  setError: (val) => set({ error: val }),
  setLanguage: (val) => set({ language: val }),
  setConfidence: (val) => set({ confidence: val }),
  setVoiceState: (val) => set({ voiceState: val }),
  resetVoice: () =>
    set({
      isListening: false,
      transcript: '',
      interimTranscript: '',
      error: null,
      confidence: 0,
      voiceState: 'idle',
    }),
}));
