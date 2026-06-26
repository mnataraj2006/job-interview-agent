import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ChatMessage, ChatSession, Topic, RoadmapWeek, AiResponse } from '@/types/ai.types';
import { v4 as uuidv4 } from 'uuid';

// ─── State Interfaces ──────────────────────────────────────────────────────────
interface ReadinessScoreState {
  overall: number;
  dsa: number; oop: number; dbms: number; os: number; cn: number; hr: number;
  lastUpdated: string | null;
}

interface InterviewProgress {
  sessionId: string | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  isActive: boolean;
}

interface CareerPilotState {
  // ── Chat ────────────────────────────────────────────────────────────────────
  sessions: ChatSession[];
  activeSessionId: string | null;
  messages: ChatMessage[];
  isStreaming: boolean;
  streamBuffer: string;
  error: string | null;

  // ── Dashboard State ─────────────────────────────────────────────────────────
  readinessScore: ReadinessScoreState;
  topicChecklist: Topic[];
  roadmap: RoadmapWeek[];
  interviewProgress: InterviewProgress;
  settings: {
    targetRole: string;
    targetCompany: string;
    experienceLevel: 'Junior' | 'Mid' | 'Senior';
    modelSelected: string;
    prepMode: 'Technical' | 'Behavioral' | 'Mixed';
  };

  // ── Chat Actions ─────────────────────────────────────────────────────────────
  setActiveSession: (sessionId: string | null) => void;
  setSessions: (sessions: ChatSession[]) => void;
  addSession: (session: ChatSession) => void;
  removeSession: (sessionId: string) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addUserMessage: (content: string) => ChatMessage;
  addAssistantMessage: (response: AiResponse, sessionId?: string) => void;
  updateStreamingMessage: (token: string) => void;
  finalizeStreamingMessage: (response: AiResponse) => void;
  setStreaming: (streaming: boolean) => void;
  setError: (error: string | null) => void;
  clearMessages: () => void;

  // ── Dashboard Actions ────────────────────────────────────────────────────────
  updateReadinessScore: (overall: number, breakdown?: Partial<ReadinessScoreState>) => void;
  setTopicChecklist: (topics: Topic[]) => void;
  completeTopic: (topicId: string) => void;
  setRoadmap: (weeks: RoadmapWeek[]) => void;
  completeWeek: (weekNumber: number) => void;
  setInterviewProgress: (progress: Partial<InterviewProgress>) => void;
  resetInterviewProgress: () => void;
  updateSettings: (settings: Partial<CareerPilotState['settings']>) => void;
}

// ─── Initial State ─────────────────────────────────────────────────────────────
const initialReadinessScore: ReadinessScoreState = {
  overall: 0, dsa: 0, oop: 0, dbms: 0, os: 0, cn: 0, hr: 0,
  lastUpdated: null,
};

const initialInterviewProgress: InterviewProgress = {
  sessionId: null, currentQuestionIndex: 0, totalQuestions: 0, isActive: false,
};

const initialSettings = {
  targetRole: 'Software Engineer',
  targetCompany: 'Google',
  experienceLevel: 'Junior' as const,
  modelSelected: 'gemini-3.1-flash-lite',
  prepMode: 'Mixed' as const,
};

// ─── Store ─────────────────────────────────────────────────────────────────────
export const useCareerPilotStore = create<CareerPilotState>()(
  persist(
    (set, get) => ({
      // ── Initial Values ───────────────────────────────────────────────────────
      sessions: [],
      activeSessionId: null,
      messages: [],
      isStreaming: false,
      streamBuffer: '',
      error: null,
      readinessScore: initialReadinessScore,
      topicChecklist: [],
      roadmap: [],
      interviewProgress: initialInterviewProgress,
      settings: initialSettings,

      // ── Chat Actions ─────────────────────────────────────────────────────────
      setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),

      setSessions: (sessions) => set({ sessions }),

      addSession: (session) =>
        set(state => ({ sessions: [session, ...state.sessions] })),

      removeSession: (sessionId) =>
        set(state => ({
          sessions: state.sessions.filter(s => s._id !== sessionId),
          activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
          messages: state.activeSessionId === sessionId ? [] : state.messages,
        })),

      setMessages: (messages) => set({ messages }),

      addUserMessage: (content) => {
        const message: ChatMessage = {
          id: uuidv4(),
          role: 'user',
          content,
          ui: [],
          timestamp: new Date(),
        };
        set(state => ({ messages: [...state.messages, message] }));
        return message;
      },

      addAssistantMessage: (response, _sessionId) => {
        const message: ChatMessage = {
          id: uuidv4(),
          role: 'assistant',
          content: response.message,
          ui: response.ui,
          timestamp: new Date(),
        };
        set(state => ({
          messages: [...state.messages, message],
          streamBuffer: '',
          isStreaming: false,
        }));
      },

      updateStreamingMessage: (token) => {
        const buffer = get().streamBuffer + token;
        set({ streamBuffer: buffer });
      },

      finalizeStreamingMessage: (response) => {
        const message: ChatMessage = {
          id: uuidv4(),
          role: 'assistant',
          content: response.message,
          ui: response.ui,
          timestamp: new Date(),
          isStreaming: false,
        };
        set(state => ({
          messages: [...state.messages, message],
          streamBuffer: '',
          isStreaming: false,
        }));
      },

      setStreaming: (streaming) => set({ isStreaming: streaming }),

      setError: (error) => set({ error }),

      clearMessages: () => set({ messages: [], streamBuffer: '' }),

      // ── Dashboard Actions ────────────────────────────────────────────────────
      updateReadinessScore: (overall, breakdown = {}) =>
        set(state => ({
          readinessScore: {
            ...state.readinessScore,
            ...breakdown,
            overall,
            lastUpdated: new Date().toISOString(),
          },
        })),

      setTopicChecklist: (topics) => set({ topicChecklist: topics }),

      completeTopic: (topicId) =>
        set(state => ({
          topicChecklist: state.topicChecklist.map(t =>
            t.id === topicId ? { ...t, completed: !t.completed } : t,
          ),
        })),

      setRoadmap: (weeks) => set({ roadmap: weeks }),

      completeWeek: (weekNumber) =>
        set(state => ({
          roadmap: state.roadmap.map(w =>
            w.week === weekNumber ? { ...w, completed: true } : w,
          ),
        })),

      setInterviewProgress: (progress) =>
        set(state => ({
          interviewProgress: { ...state.interviewProgress, ...progress },
        })),

      resetInterviewProgress: () =>
        set({ interviewProgress: initialInterviewProgress }),

      updateSettings: (newSettings) =>
        set(state => ({
          settings: { ...state.settings, ...newSettings },
        })),
    }),
    {
      name: 'careerpilot-store',
      storage: createJSONStorage(() => localStorage),
      // Persist only dashboard state — chat messages are ephemeral per session
      partialize: (state) => ({
        readinessScore: state.readinessScore,
        topicChecklist: state.topicChecklist,
        roadmap: state.roadmap,
        activeSessionId: state.activeSessionId,
        sessions: state.sessions,
        settings: state.settings,
      }),
    },
  ),
);
