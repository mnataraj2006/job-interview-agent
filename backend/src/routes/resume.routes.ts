import { Router } from 'express';
import { resumeController } from '../controllers/resume.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { resumeUpload } from '../config/multer.config';
import {
  getResumeSchema,
  analyzeResumeSchema,
  getAnalysisSchema,
  deleteResumeSchema,
  listResumesSchema,
} from '../validators/resume.validator';
import rateLimit from 'express-rate-limit';
import { ErrorCode } from '../types/errors.types';

const router = Router();

// ─── Resume-specific rate limiters ────────────────────────────────────────────
// Upload: 10 per hour (AI calls are expensive)
const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many resume uploads. Limit: 10 per hour.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
});

// AI analysis: 20 per hour
const analysisRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many analysis requests. Limit: 20 per hour.',
    errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
  },
});

// ─── All resume routes require authentication ─────────────────────────────────
router.use(authenticateUser);

/**
 * @swagger
 * /resume/upload:
 *   post:
 *     summary: Upload and analyze a resume
 *     tags: [Resume]
 */
router.post(
  '/upload',
  uploadRateLimiter,
  resumeUpload.single('file'),       // Multer processes multipart/form-data
  resumeController.upload.bind(resumeController),
);

/**
 * @swagger
 * /resume:
 *   get:
 *     summary: List user's resumes
 *     tags: [Resume]
 */
router.get(
  '/',
  validate(listResumesSchema),
  resumeController.listResumes.bind(resumeController),
);

/**
 * @swagger
 * /resume/analysis/{id}:
 *   get:
 *     summary: Get AI analysis for a resume
 *     tags: [Resume]
 */
// NOTE: /analysis/:id must come BEFORE /:id to avoid route shadowing
router.get(
  '/analysis/:id',
  validate(getAnalysisSchema),
  resumeController.getAnalysis.bind(resumeController),
);

/**
 * @swagger
 * /resume/{id}:
 *   get:
 *     summary: Get resume details
 *     tags: [Resume]
 */
router.get(
  '/:id',
  validate(getResumeSchema),
  resumeController.getResume.bind(resumeController),
);

/**
 * @swagger
 * /resume/analyze/{id}:
 *   post:
 *     summary: Re-run AI analysis on existing resume
 *     tags: [Resume]
 */
router.post(
  '/analyze/:id',
  analysisRateLimiter,
  validate(analyzeResumeSchema),
  resumeUpload.single('file'),      // Optional file for re-parsing
  resumeController.analyzeResume.bind(resumeController),
);

/**
 * @swagger
 * /resume/{id}:
 *   delete:
 *     summary: Delete a resume
 *     tags: [Resume]
 */
router.delete(
  '/:id',
  validate(deleteResumeSchema),
  resumeController.deleteResume.bind(resumeController),
);

export default router;
