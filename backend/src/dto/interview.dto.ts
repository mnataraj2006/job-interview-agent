import { InterviewType, ExperienceLevel, InterviewDifficulty } from '../models/interviewSession.model';

// ─── Dynamic UI Envelope ───────────────────────────────────────────────────────
export interface DynamicUiResponseDto<T = unknown> {
  message: string;
  ui: {
    component: 'feedbackCard' | 'scoreCard' | 'readinessWidget' | 'nextQuestionCard' | 'interviewSummary';
    data: T;
  };
}

// ─── Next Question Card Data DTO ───────────────────────────────────────────────
export interface NextQuestionCardDto {
  sessionId: string;
  questionId: string;
  questionText: string;
  category: string;
  difficulty: string;
  currentQuestionIndex: number;
  maxQuestions: number;
}

// ─── Feedback Card Data DTO ────────────────────────────────────────────────────
export interface FeedbackCardDto {
  sessionId: string;
  questionId: string;
  score: number;
  evaluation: {
    correctness: number;
    completeness: number;
    clarity: number;
    confidence: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  modelAnswer: string;
}

// ─── Interview Summary Data DTO ───────────────────────────────────────────────
export interface InterviewSummaryDto {
  sessionId: string;
  role: string;
  company: string;
  interviewType: string;
  overallScore: number;
  completedAt: Date;
  totalQuestions: number;
  strengthsSummary: string[];
  weaknessesSummary: string[];
}

// ─── Session Details DTO ───────────────────────────────────────────────────────
export interface InterviewSessionDetailsDto {
  id: string;
  role: string;
  company: string;
  interviewType: InterviewType;
  experienceLevel: ExperienceLevel;
  difficulty: InterviewDifficulty;
  status: string;
  overallScore: number;
  startedAt: Date;
  completedAt: Date | null;
  questions: Array<{
    id: string;
    questionText: string;
    category: string;
    difficulty: string;
    orderIndex: number;
    answer: {
      id: string;
      answerText: string;
      score: number;
      evaluation: {
        correctness: number;
        completeness: number;
        clarity: number;
        confidence: number;
        communication: number;
      };
      strengths: string[];
      weaknesses: string[];
      improvements: string[];
      modelAnswer: string;
    } | null;
  }>;
}

// ─── Analytics Response DTO ────────────────────────────────────────────────────
export interface InterviewAnalyticsDto {
  totalInterviews: number;
  averageScore: number;
  weakAreas: string[];
  strongAreas: string[];
  improvementTrend: Array<{
    date: string;
    score: number;
  }>;
}

// ─── Readiness Score Response DTO ──────────────────────────────────────────────
export interface ReadinessScoreDto {
  dsa: number;
  oop: number;
  dbms: number;
  os: number;
  cn: number;
  hr: number;
  overall: number;
}
