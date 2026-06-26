import { Router } from 'express';
import authRoutes from './auth.routes';
import resumeRoutes from './resume.routes';
import interviewRoutes from './interview.routes';
import chatRoutes from './chat.routes';
import memoryRoutes from './memory.routes';
import agentRoutes from './agent.routes';
import jobRoutes from './job.routes';

const router = Router();

// ─── Route Registry ────────────────────────────────────────────────────────────
router.use('/auth', authRoutes);
router.use('/resume', resumeRoutes);
router.use('/interview', interviewRoutes);
router.use('/chat', chatRoutes);
router.use('/memory', memoryRoutes);
router.use('/agent', agentRoutes);
router.use('/jobs', jobRoutes);

// Future modules plug in here:
// router.use('/users',     userRoutes);
// router.use('/resume',    resumeRoutes);
// router.use('/interview', interviewRoutes);
// router.use('/roadmap',   roadmapRoutes);
// router.use('/analytics', analyticsRoutes);
// router.use('/admin',     adminRoutes);

export default router;
