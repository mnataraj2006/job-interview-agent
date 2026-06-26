import { Job } from 'bullmq';
import { logger } from '../utils/logger';
import { interviewService } from '../services/interview.service';
import { sseService } from '../services/sse.service';

export interface InterviewJobPayload {
  userId: string;
  sessionId: string;
  questionId: string;
  answerText: string;
}

export const interviewProcessor = async (job: Job<InterviewJobPayload>) => {
  const { userId, sessionId, questionId, answerText } = job.data;

  logger.info(`Processor: Starting interview evaluation for job ${job.id} (user=${userId}, session=${sessionId})`);

  try {
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Processing',
      progress: 30,
      message: 'Running AI evaluation on your answer...',
    });

    const result = await interviewService.submitAnswer(userId, {
      sessionId,
      questionId,
      answerText,
    });

    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Completed',
      progress: 100,
      message: 'AI grading completed successfully!',
      result,
    });

    logger.info(`Processor: Interview job ${job.id} evaluation completed.`);

    return result;

  } catch (err: any) {
    logger.error(`Processor: Interview job ${job.id} failed:`, err);
    
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Failed',
      progress: 100,
      message: `Evaluation failed: ${err.message}`,
      error: err.message,
    });

    throw err;
  }
};
