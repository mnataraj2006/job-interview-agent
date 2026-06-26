import { Router } from 'express';
import { agentController } from '../controllers/agent.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import rateLimit from 'express-rate-limit';

const router = Router();

// ─── Agent-Specific Rate Limiter ────────────────────────────────────────────────
const agentRateLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 minute
  max: 20,               // 20 requests per minute
  message: {
    success: false,
    message: 'Too many agent requests. Please wait a moment.',
    errorCode: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// All agent routes require authentication
router.use(authenticateUser);

/**
 * POST /api/agent/chat
 * Full RAG AI Agent Chat endpoint.
 */
router.post('/chat', agentRateLimiter, agentController.chat);

/**
 * POST /api/agent/plan
 * Formulate an execution plan without execution.
 */
router.post('/plan', agentController.plan);

/**
 * POST /api/agent/execute
 * Execute a specific tool directly by name.
 */
router.post('/execute', agentController.execute);

/**
 * GET /api/agent/history
 * Fetch active conversation context and settings.
 */
router.get('/history', agentController.getHistory);

/**
 * GET /api/agent/executions
 * List user's agent execution traces.
 */
router.get('/executions', agentController.listExecutions);

/**
 * GET /api/agent/execution/:id
 * Fetch detail trace of an agent execution by ID.
 */
router.get('/execution/:id', agentController.getExecution);

export default router;
