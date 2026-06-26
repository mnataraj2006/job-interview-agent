import { z } from 'zod';

// ─── Whitelisted Component Names ───────────────────────────────────────────────
export const ALLOWED_COMPONENTS = [
  'dashboardCard',
  'readinessScore',
  'topicChecklist',
  'feedbackCard',
  'interviewQuestionCard',
  'interviewSummary',
  'skillGapCard',
  'roadmapCard',
  'action',
] as const;

export type ComponentName = (typeof ALLOWED_COMPONENTS)[number];

export const ALLOWED_ACTIONS = [
  'updateScore',
  'updateChecklist',
  'addQuestion',
  'completeTopic',
  'createRoadmap',
  'generateSummary',
] as const;

export type ActionType = (typeof ALLOWED_ACTIONS)[number];

// ─── Component Data Types ──────────────────────────────────────────────────────
export interface DashboardCardData {
  title: string;
  progress: number;
  description?: string;
  trend?: 'up' | 'down' | 'stable';
}

export interface ReadinessScoreData {
  score: number;
  breakdown?: {
    dsa?: number;
    oop?: number;
    dbms?: number;
    os?: number;
    cn?: number;
    hr?: number;
  };
  message?: string;
}

export interface Topic {
  id: string;
  label: string;
  completed: boolean;
  priority?: 'high' | 'medium' | 'low';
  estimatedHours?: number;
}

export interface TopicChecklistData {
  topics: Topic[];
  targetDate?: string;
  category?: string;
}

export interface FeedbackCardData {
  score: number;
  strengths: string[];
  weaknesses: string[];
  improvements?: string[];
  modelAnswer?: string;
  questionText?: string;
}

export interface InterviewQuestionCardData {
  question: string;
  category?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  hint?: string;
  sessionId?: string;
  questionId?: string;
}

export interface RoadmapWeek {
  week: number;
  title: string;
  topics: string[];
  resources?: string[];
  completed: boolean;
}

export interface InterviewSummaryData {
  overallScore?: number;
  totalQuestions?: number;
  role?: string;
  company?: string;
  strengthsSummary?: string[];
  weaknessesSummary?: string[];
  recommendations?: string[];
}

export interface SkillGap {
  skill: string;
  currentLevel: number;
  requiredLevel: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface SkillGapCardData {
  role?: string;
  company?: string;
  gaps?: SkillGap[];
  summary?: string;
}

export interface RoadmapCardData {
  title?: string;
  company?: string;
  role?: string;
  totalWeeks?: number;
  weeks?: RoadmapWeek[];
}

export interface ActionData {
  type: ActionType;
  value?: number | string | boolean | Record<string, unknown>;
  payload?: Record<string, unknown>;
}

// ─── Discriminated UI Block Union ──────────────────────────────────────────────
export type UiBlock =
  | { component: 'dashboardCard';         data: DashboardCardData }
  | { component: 'readinessScore';        data: ReadinessScoreData }
  | { component: 'topicChecklist';        data: TopicChecklistData }
  | { component: 'feedbackCard';          data: FeedbackCardData }
  | { component: 'interviewQuestionCard'; data: InterviewQuestionCardData }
  | { component: 'interviewSummary';      data: InterviewSummaryData }
  | { component: 'skillGapCard';          data: SkillGapCardData }
  | { component: 'roadmapCard';           data: RoadmapCardData }
  | { component: 'action';               data: ActionData };

// ─── Root AI Response ──────────────────────────────────────────────────────────
export interface AiResponse {
  message: string;
  ui: UiBlock[];
}

// ─── SSE Event Types ───────────────────────────────────────────────────────────
export interface SseSessionEvent { sessionId: string; }
export interface SseTokenEvent   { token: string; }
export interface SseDoneEvent    { sessionId: string; }
export interface SseErrorEvent   { message: string; }

// ─── Chat Message ──────────────────────────────────────────────────────────────
export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  ui: UiBlock[];
  timestamp: Date;
  isStreaming?: boolean;
}

// ─── Chat Session ──────────────────────────────────────────────────────────────
export interface ChatSession {
  _id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface ChatSessionDetail extends ChatSession {
  messages: ChatMessage[];
}

// ─── Zod schema (frontend validation) ─────────────────────────────────────────
export const aiResponseSchema = z.object({
  message: z.string().min(1),
  ui: z
    .array(
      z.object({
        component: z.enum(ALLOWED_COMPONENTS),
        data: z.record(z.string(), z.unknown()),
      }),
    )
    .default([]),
});
