import { Router } from 'express';
import { jobController } from '../controllers/job.controller';
import { authenticateUser, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  resumeJobSchema,
  interviewJobSchema,
  reportJobSchema,
  emailJobSchema,
} from '../validators/job.validator';

const router = Router();

// SSE Stream route - supports optionalAuth so EventSource query parameter token fallback works
router.get(
  '/status/stream',
  optionalAuth,
  jobController.subscribeStatusUpdates.bind(jobController)
);

// Protect all other routes
router.use(authenticateUser);

router.post(
  '/resume',
  validate(resumeJobSchema),
  jobController.submitResume.bind(jobController)
);

router.post(
  '/interview',
  validate(interviewJobSchema),
  jobController.submitInterview.bind(jobController)
);

router.post(
  '/analytics',
  jobController.submitAnalytics.bind(jobController)
);

router.post(
  '/report',
  validate(reportJobSchema),
  jobController.submitReport.bind(jobController)
);

router.post(
  '/email',
  validate(emailJobSchema),
  jobController.submitEmail.bind(jobController)
);

router.get(
  '/history',
  jobController.getHistory.bind(jobController)
);

router.get(
  '/:jobId',
  jobController.getJobStatus.bind(jobController)
);

export default router;
