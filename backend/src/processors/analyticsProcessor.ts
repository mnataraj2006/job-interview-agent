import { Job } from 'bullmq';
import { logger } from '../utils/logger';
import { readinessScoreService } from '../services/readiness.service';
import { interviewService } from '../services/interview.service';
import { sseService } from '../services/sse.service';

export interface AnalyticsJobPayload {
  userId: string;
}

export const analyticsProcessor = async (job: Job<AnalyticsJobPayload>) => {
  const { userId } = job.data;

  logger.info(`Processor: Starting analytics generation for job ${job.id} (user=${userId})`);

  try {
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Processing',
      progress: 40,
      message: 'Analyzing topic scores and readiness trend...',
    });

    const [readinessProfile, interviewAnalytics] = await Promise.all([
      readinessScoreService.getOrCreateProfile(userId),
      interviewService.getUserAnalytics(userId),
    ]);

    // Perform learning velocity calculation (mock or basic change in last 3 completed sessions)
    const trends = interviewAnalytics.improvementTrend || [];
    let learningVelocity = 'Moderate';
    if (trends.length >= 3) {
      const recent = trends.slice(-3);
      const diff = recent[recent.length - 1].score - recent[0].score;
      learningVelocity = diff > 15 ? 'Fast' : diff < 0 ? 'Negative' : 'Steady';
    }

    const result = {
      overallScore: readinessProfile.overall,
      weakAreas: interviewAnalytics.weakAreas,
      strongAreas: interviewAnalytics.strongAreas,
      learningVelocity,
      totalInterviews: interviewAnalytics.totalInterviews,
      improvementTrend: trends,
      calculatedAt: new Date(),
    };

    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Completed',
      progress: 100,
      message: 'Analytics calculation completed successfully!',
      result,
    });

    logger.info(`Processor: Analytics job ${job.id} completed.`);

    return result;

  } catch (err: any) {
    logger.error(`Processor: Analytics job ${job.id} failed:`, err);
    
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Failed',
      progress: 100,
      message: `Analytics computation failed: ${err.message}`,
      error: err.message,
    });

    throw err;
  }
};
