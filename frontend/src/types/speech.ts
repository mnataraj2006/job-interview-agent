// ─── Speech Recognition Types ──────────────────────────────────────────────────

export type MicPermission = 'idle' | 'granted' | 'denied' | 'prompt';

export type VoiceState =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'processing'
  | 'error'
  | 'unsupported';

export type SpeechErrorCode =
  | 'no-speech'
  | 'audio-capture'
  | 'not-allowed'
  | 'network'
  | 'aborted'
  | 'service-not-allowed'
  | 'bad-grammar'
  | 'language-not-supported'
  | 'unknown';

export interface SpeechError {
  code: SpeechErrorCode;
  message: string;
}

export interface SpeechRecognitionState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  interimTranscript: string;
  finalTranscript: string;
  permission: MicPermission;
  error: SpeechError | null;
  language: string;
  confidence: number;
  voiceState: VoiceState;
}

export interface UseSpeechRecognitionReturn extends SpeechRecognitionState {
  startListening: () => Promise<void>;
  stopListening: () => void;
  resetTranscript: () => void;
  setLanguage: (lang: string) => void;
  clearError: () => void;
}

// ─── Web Speech API type augmentations ────────────────────────────────────────

export interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

export interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

export interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

export interface SpeechRecognitionErrorEvent extends Event {
  readonly error: SpeechErrorCode;
  readonly message: string;
}

export interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null;
  onspeechend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onnomatch: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
}

export interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionConstructor | undefined;
    webkitSpeechRecognition: SpeechRecognitionConstructor | undefined;
  }
}

// ─── Voice Store State ────────────────────────────────────────────────────────

export interface VoiceStore {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  permission: MicPermission;
  error: SpeechError | null;
  language: string;
  confidence: number;
  voiceState: VoiceState;
  setListening: (val: boolean) => void;
  setTranscript: (val: string) => void;
  setInterimTranscript: (val: string) => void;
  setPermission: (val: MicPermission) => void;
  setError: (val: SpeechError | null) => void;
  setLanguage: (val: string) => void;
  setConfidence: (val: number) => void;
  setVoiceState: (val: VoiceState) => void;
  resetVoice: () => void;
}
