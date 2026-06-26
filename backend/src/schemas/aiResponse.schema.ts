import { z } from 'zod';

// ─── Whitelisted Component Names ───────────────────────────────────────────────
// SECURITY: Only these component names are allowed. Any other value will fail
// validation and be rejected before reaching the frontend.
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
  'memoryInsightCard',
  'learningTrendCard',
  'improvementCard',
  'weakTopicCard',
] as const;

export type ComponentName = (typeof ALLOWED_COMPONENTS)[number];

// ─── Action Types ──────────────────────────────────────────────────────────────
export const ALLOWED_ACTIONS = [
  'updateScore',
  'updateChecklist',
  'addQuestion',
  'completeTopic',
  'createRoadmap',
  'generateSummary',
] as const;

export type ActionType = (typeof ALLOWED_ACTIONS)[number];

// ─── Per-Component Data Schemas ────────────────────────────────────────────────

const dashboardCardDataSchema = z.object({
  title: z.string().min(1).max(100),
  progress: z.number().min(0).max(100),
  description: z.string().optional(),
  trend: z.enum(['up', 'down', 'stable']).optional(),
});

const readinessScoreDataSchema = z.object({
  score: z.number().min(0).max(100),
  breakdown: z
    .object({
      dsa: z.number().min(0).max(100).optional(),
      oop: z.number().min(0).max(100).optional(),
      dbms: z.number().min(0).max(100).optional(),
      os: z.number().min(0).max(100).optional(),
      cn: z.number().min(0).max(100).optional(),
      hr: z.number().min(0).max(100).optional(),
    })
    .optional(),
  message: z.string().optional(),
});

const topicSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(200),
  completed: z.boolean().default(false),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  estimatedHours: z.number().positive().optional(),
});

const topicChecklistDataSchema = z.object({
  topics: z.array(topicSchema).max(50),
  targetDate: z.string().optional(),
  category: z.string().optional(),
});

const feedbackCardDataSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string().max(500)).max(10),
  weaknesses: z.array(z.string().max(500)).max(10),
  improvements: z.array(z.string().max(500)).max(10).optional(),
  modelAnswer: z.string().max(2000).optional(),
  questionText: z.string().max(1000).optional(),
});

const interviewQuestionCardDataSchema = z.object({
  question: z.string().min(1).max(1000),
  category: z.string().optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  hint: z.string().max(500).optional(),
  sessionId: z.string().optional(),
  questionId: z.string().optional(),
});

const roadmapWeekSchema = z.object({
  week: z.number().positive(),
  title: z.string().max(200),
  topics: z.array(z.string().max(200)),
  resources: z.array(z.string().max(500)).optional(),
  completed: z.boolean().default(false),
});

const interviewSummaryDataSchema = z.object({
  overallScore: z.number().min(0).max(100).optional(),
  totalQuestions: z.number().optional(),
  role: z.string().optional(),
  company: z.string().optional(),
  strengthsSummary: z.array(z.string().max(500)).optional(),
  weaknessesSummary: z.array(z.string().max(500)).optional(),
  recommendations: z.array(z.string().max(500)).optional(),
});

const skillGapCardDataSchema = z.object({
  role: z.string().optional(),
  company: z.string().optional(),
  gaps: z
    .array(
      z.object({
        skill: z.string().max(100),
        currentLevel: z.number().min(0).max(100),
        requiredLevel: z.number().min(0).max(100),
        priority: z.enum(['critical', 'high', 'medium', 'low']),
      }),
    )
    .max(20)
    .optional(),
  summary: z.string().max(1000).optional(),
});

const roadmapCardDataSchema = z.object({
  title: z.string().max(200).optional(),
  company: z.string().optional(),
  role: z.string().optional(),
  totalWeeks: z.number().positive().optional(),
  weeks: z.array(roadmapWeekSchema).max(20).optional(),
});

const actionDataSchema = z.object({
  type: z.enum(ALLOWED_ACTIONS),
  value: z.union([z.number(), z.string(), z.boolean(), z.record(z.unknown())]).optional(),
  payload: z.record(z.unknown()).optional(),
});

const memoryInsightCardDataSchema = z.object({
  title: z.string().min(1).max(100),
  message: z.string().min(1).max(1000),
});

const learningTrendCardDataSchema = z.object({
  title: z.string().min(1).max(100),
  trends: z.array(
    z.object({
      topic: z.string().min(1).max(100),
      score: z.number().min(0).max(100),
      trend: z.enum(['improving', 'declining', 'stable']),
    })
  ).max(20),
});

const improvementCardDataSchema = z.object({
  title: z.string().min(1).max(100),
  message: z.string().min(1).max(1000),
  tips: z.array(z.string().max(500)).max(10),
});

const weakTopicCardDataSchema = z.object({
  title: z.string().min(1).max(100),
  topics: z.array(z.string().max(100)).max(20),
});

// ─── Discriminated UI Block Schema ─────────────────────────────────────────────
const uiBlockSchema = z.discriminatedUnion('component', [
  z.object({ component: z.literal('dashboardCard'),         data: dashboardCardDataSchema }),
  z.object({ component: z.literal('readinessScore'),        data: readinessScoreDataSchema }),
  z.object({ component: z.literal('topicChecklist'),        data: topicChecklistDataSchema }),
  z.object({ component: z.literal('feedbackCard'),          data: feedbackCardDataSchema }),
  z.object({ component: z.literal('interviewQuestionCard'), data: interviewQuestionCardDataSchema }),
  z.object({ component: z.literal('interviewSummary'),      data: interviewSummaryDataSchema }),
  z.object({ component: z.literal('skillGapCard'),          data: skillGapCardDataSchema }),
  z.object({ component: z.literal('roadmapCard'),           data: roadmapCardDataSchema }),
  z.object({ component: z.literal('action'),                data: actionDataSchema }),
  z.object({ component: z.literal('memoryInsightCard'),     data: memoryInsightCardDataSchema }),
  z.object({ component: z.literal('learningTrendCard'),     data: learningTrendCardDataSchema }),
  z.object({ component: z.literal('improvementCard'),       data: improvementCardDataSchema }),
  z.object({ component: z.literal('weakTopicCard'),         data: weakTopicCardDataSchema }),
]);

// ─── Root AI Response Schema ───────────────────────────────────────────────────
export const aiResponseSchema = z.object({
  message: z.string().min(1).max(4000),
  ui: z.array(uiBlockSchema).max(10).default([]),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;
export type UiBlock = z.infer<typeof uiBlockSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type RoadmapWeek = z.infer<typeof roadmapWeekSchema>;
export type DashboardCardData = z.infer<typeof dashboardCardDataSchema>;
export type ReadinessScoreData = z.infer<typeof readinessScoreDataSchema>;
export type TopicChecklistData = z.infer<typeof topicChecklistDataSchema>;
export type FeedbackCardData = z.infer<typeof feedbackCardDataSchema>;
export type InterviewQuestionCardData = z.infer<typeof interviewQuestionCardDataSchema>;
export type InterviewSummaryData = z.infer<typeof interviewSummaryDataSchema>;
export type SkillGapCardData = z.infer<typeof skillGapCardDataSchema>;
export type RoadmapCardData = z.infer<typeof roadmapCardDataSchema>;
export type ActionData = z.infer<typeof actionDataSchema>;
