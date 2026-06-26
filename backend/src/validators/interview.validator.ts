import { z } from 'zod';

const MONGO_ID_REGEX = /^[a-fA-F0-9]{24}$/;

// ─── Start Interview Validator ──────────────────────────────────────────────────
export const startInterviewSchema = z.object({
  body: z.object({
    role: z
      .string({ required_error: 'Role is required' })
      .min(2, 'Role must be at least 2 characters')
      .max(100, 'Role cannot exceed 100 characters'),
    
    company: z
      .string({ required_error: 'Company is required' })
      .min(2, 'Company must be at least 2 characters')
      .max(100, 'Company cannot exceed 100 characters'),
    
    experienceLevel: z.enum(['Fresher', 'Junior', 'Mid', 'Senior'], {
      required_error: 'Experience level is required',
      invalid_type_error: 'Experience level must be Fresher, Junior, Mid, or Senior',
    }),
    
    interviewType: z.enum(['HR', 'Technical', 'Behavioral'], {
      required_error: 'Interview type is required',
      invalid_type_error: 'Interview type must be HR, Technical, or Behavioral',
    }),
    
    difficulty: z.enum(['Easy', 'Medium', 'Hard'], {
      required_error: 'Difficulty is required',
      invalid_type_error: 'Difficulty must be Easy, Medium, or Hard',
    }),
  }),
});

// ─── Get Next Question Validator ───────────────────────────────────────────────
export const getNextQuestionSchema = z.object({
  body: z.object({
    sessionId: z
      .string({ required_error: 'Session ID is required' })
      .regex(MONGO_ID_REGEX, 'Invalid Session ID format'),
  }),
});

// ─── Submit Answer Validator ───────────────────────────────────────────────────
export const submitAnswerSchema = z.object({
  body: z.object({
    sessionId: z
      .string({ required_error: 'Session ID is required' })
      .regex(MONGO_ID_REGEX, 'Invalid Session ID format'),
    
    questionId: z
      .string({ required_error: 'Question ID is required' })
      .regex(MONGO_ID_REGEX, 'Invalid Question ID format'),
    
    answerText: z
      .string({ required_error: 'Answer text is required' })
      .min(1, 'Answer text cannot be empty')
      .max(10000, 'Answer text cannot exceed 10,000 characters'),
  }),
});

// ─── Mongo ID Param Validator ──────────────────────────────────────────────────
export const interviewIdParamSchema = z.object({
  params: z.object({
    id: z
      .string({ required_error: 'Interview Session ID is required' })
      .regex(MONGO_ID_REGEX, 'Invalid Session ID format'),
  }),
});
