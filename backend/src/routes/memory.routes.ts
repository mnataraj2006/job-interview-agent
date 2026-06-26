import { Router } from 'express';
import { memoryController } from '../controllers/memory.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  embedResumeSchema,
  storeMemorySchema,
  retrieveMemorySchema,
  searchMemorySchema,
  deleteMemorySchema,
} from '../validators/memory.validator';
import rateLimit from 'express-rate-limit';

const router = Router();

// Cache and Search Rate limit: max 60 requests per minute
const searchRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: {
    success: false,
    message: 'Too many search requests. Please wait a moment.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// All memory routes require authentication
router.use(authenticateUser);

router.post(
  '/embed-resume',
  validate(embedResumeSchema),
  memoryController.embedResume.bind(memoryController)
);

router.post(
  '/store',
  validate(storeMemorySchema),
  memoryController.storeDirect.bind(memoryController)
);

router.post(
  '/retrieve',
  searchRateLimiter,
  validate(retrieveMemorySchema),
  memoryController.retrieve.bind(memoryController)
);

router.post(
  '/search',
  searchRateLimiter,
  validate(searchMemorySchema),
  memoryController.search.bind(memoryController)
);

router.get(
  '/user',
  memoryController.getUserSummary.bind(memoryController)
);

router.delete(
  '/:id',
  validate(deleteMemorySchema),
  memoryController.deleteChunk.bind(memoryController)
);

export default router;
