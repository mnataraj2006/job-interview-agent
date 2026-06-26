import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import rateLimit from 'express-rate-limit';

const router = Router();

// ─── Chat-Specific Rate Limiter ────────────────────────────────────────────────
// More permissive than auth, but still protects against abuse.
const chatRateLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 minute
  max: 20,               // 20 messages per minute per user
  message: {
    success: false,
    message: 'Too many messages. Please wait a moment.',
    errorCode: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── All chat routes require authentication ─────────────────────────────────────
router.use(authenticateUser);

/**
 * POST /api/chat/message
 * Send a message — returns SSE stream of AI response
 */
router.post('/message', chatRateLimiter, chatController.sendMessage);

/**
 * GET /api/chat/sessions
 * List all chat sessions for the authenticated user
 */
router.get('/sessions', chatController.listSessions);

/**
 * GET /api/chat/sessions/:id
 * Get a specific session with full message history
 */
router.get('/sessions/:id', chatController.getSession);

/**
 * DELETE /api/chat/sessions/:id
 * Soft-delete a chat session
 */
router.delete('/sessions/:id', chatController.deleteSession);

export default router;
