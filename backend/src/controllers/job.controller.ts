import { Request as ExpressRequest, Response as ExpressResponse, NextFunction as ExpressNextFunction } from 'express';
import { jobService } from '../services/job.service';
import { sseService } from '../services/sse.service';
import { sendSuccess } from '../utils/response.util';
import { AuthenticatedRequest } from '../types/global.types';
import { verifyAccessToken } from '../utils/jwt.util';
import { NotFoundError } from '../types/errors.types';
import { logger } from '../utils/logger';

export class JobController {
  /**
   * Submits a resume analysis background job.
   */
  async submitResume(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { resumeId, fileUrl, fileType } = req.body;

      const trace = await jobService.enqueueResumeJob(userId, resumeId, fileUrl, fileType);
      
      sendSuccess(res, 'Resume processing job queued successfully', {
        jobId: trace.jobId,
        status: trace.status,
      }, 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submits an interview grading background job.
   */
  async submitInterview(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { sessionId, questionId, answerText } = req.body;

      const trace = await jobService.enqueueInterviewJob(userId, sessionId, questionId, answerText);
      
      sendSuccess(res, 'Interview evaluation job queued successfully', {
        jobId: trace.jobId,
        status: trace.status,
      }, 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submits an analytics calculation background job.
   */
  async submitAnalytics(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;

      const trace = await jobService.enqueueAnalyticsJob(userId);
      
      sendSuccess(res, 'Analytics generation job queued successfully', {
        jobId: trace.jobId,
        status: trace.status,
      }, 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submits a report compilation background job.
   */
  async submitReport(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { sessionId, type } = req.body;

      const trace = await jobService.enqueueReportJob(userId, sessionId, type);
      
      sendSuccess(res, 'Report compilation job queued successfully', {
        jobId: trace.jobId,
        status: trace.status,
      }, 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submits a transactional email dispatch background job.
   */
  async submitEmail(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { email, subject, body } = req.body;

      const trace = await jobService.enqueueEmailJob(userId, email, subject, body);
      
      sendSuccess(res, 'Email delivery job queued successfully', {
        jobId: trace.jobId,
        status: trace.status,
      }, 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Fetches full status details of a specific job (combines DB trace + BullMQ queue state).
   */
  async getJobStatus(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { jobId } = req.params;
      const trace = await jobService.getJobExecution(jobId);

      if (!trace) {
        throw new NotFoundError(`Job with ID ${jobId} not found`);
      }

      // Check if job is currently active or waiting in memory
      const queueStatus = await jobService.getJobStatusFromQueue(trace.queueName, jobId);

      sendSuccess(res, 'Job status retrieved successfully', {
        dbTrace: {
          jobId: trace.jobId,
          userId: trace.userId,
          queueName: trace.queueName,
          status: trace.status,
          startedAt: trace.startedAt,
          completedAt: trace.completedAt,
          duration: trace.duration,
          result: trace.result,
          error: trace.error,
        },
        queueMemory: queueStatus,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lists the job execution history of the logged-in user.
   */
  async getHistory(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const history = await jobService.getUserJobHistory(userId);
      sendSuccess(res, 'Job history retrieved successfully', history);
    } catch (error) {
      next(error);
    }
  }

  /**
   * SSE Stream endpoint. Sends real-time job events for the user.
   */
  async subscribeStatusUpdates(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      let userId: string | undefined;

      // Extract user ID from auth middleware (if request parsed) or fallback to query parameter token
      if ((req as AuthenticatedRequest).user) {
        userId = (req as AuthenticatedRequest).user.userId;
      } else {
        const token = req.query.token as string;
        if (token) {
          const decoded = verifyAccessToken(token);
          userId = decoded.userId;
        }
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication token is required (header or query parameter)',
        });
        return;
      }

      logger.info(`SSE: Initiating EventSource connection for user ${userId}`);
      sseService.register(userId, res);
    } catch (error) {
      next(error);
    }
  }
}

export const jobController = new JobController();
export default jobController;
