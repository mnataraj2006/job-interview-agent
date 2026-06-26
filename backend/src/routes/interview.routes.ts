import { Router } from 'express';
import { interviewController } from '../controllers/interview.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  startInterviewSchema,
  getNextQuestionSchema,
  submitAnswerSchema,
  interviewIdParamSchema,
} from '../validators/interview.validator';
import rateLimit from 'express-rate-limit';
import { ErrorCode } from '../types/errors.types';

const router = Router();

// ─── Interview-specific rate limiters ──────────────────────────────────────────
// Start session: 10 per hour
const startRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many interview sessions started. Limit: 10 per hour.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
});

// Questions & Answers: 60 per hour
const interactionRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many interview actions. Limit: 60 per hour.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
});

// Require JWT authentication for all interview routes
router.use(authenticateUser);

// Start a new interview
router.post(
  '/start',
  startRateLimiter,
  validate(startInterviewSchema),
  interviewController.startInterview.bind(interviewController),
);

// Fetch / generate the next question
router.post(
  '/question',
  interactionRateLimiter,
  validate(getNextQuestionSchema),
  interviewController.getNextQuestion.bind(interviewController),
);

// Submit an answer for active question
router.post(
  '/answer',
  interactionRateLimiter,
  validate(submitAnswerSchema),
  interviewController.submitAnswer.bind(interviewController),
);

// Get analytics
router.get(
  '/analytics',
  interviewController.getAnalytics.bind(interviewController),
);

// Get conversation details / history
router.get(
  '/session/:id',
  validate(interviewIdParamSchema),
  interviewController.getSessionDetails.bind(interviewController),
);

// Get/Export PDF report
router.get(
  '/report/:id',
  validate(interviewIdParamSchema),
  interviewController.getReport.bind(interviewController),
);

// Delete session and dependent data
router.delete(
  '/session/:id',
  validate(interviewIdParamSchema),
  interviewController.deleteSession.bind(interviewController),
);

export default router;
