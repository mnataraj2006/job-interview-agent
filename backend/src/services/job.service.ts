import { randomUUID } from 'crypto';
import { QueueFactory } from '../config/bullmq.config';
import { JobExecutionModel, IJobExecutionDocument } from '../models/jobExecution.model';
import { logger } from '../utils/logger';

// Priority mappings: smaller number means higher priority in BullMQ
export const JOB_PRIORITIES = {
  HIGH: 1,      // e.g. Interview evaluations
  MEDIUM: 10,   // e.g. Resumes, Analytics
  LOW: 100,     // e.g. Reports, Emails
};

export class JobService {
  /**
   * Initializes all 5 application queues.
   */
  initializeQueues(): void {
    logger.info('BullMQ: Initializing application queues...');
    QueueFactory.createQueue('resume');
    QueueFactory.createQueue('interview');
    QueueFactory.createQueue('analytics');
    QueueFactory.createQueue('report');
    QueueFactory.createQueue('email');
    logger.info('BullMQ: Queues initialized successfully.');
  }

  /**
   * Enqueues a resume processing job.
   */
  async enqueueResumeJob(
    userId: string,
    resumeId: string,
    fileUrl: string,
    fileType: 'pdf' | 'docx'
  ): Promise<IJobExecutionDocument> {
    const jobId = randomUUID();
    const trace = await JobExecutionModel.create({
      userId,
      queueName: 'resume',
      jobId,
      status: 'PENDING',
    });

    const queue = QueueFactory.getQueue('resume');
    await queue.add(
      'process',
      { userId, resumeId, fileUrl, fileType },
      { jobId, priority: JOB_PRIORITIES.MEDIUM }
    );

    logger.info(`JobService: Enqueued resume job ${jobId} for user ${userId}`);
    return trace;
  }

  /**
   * Enqueues an interview answer grading job.
   */
  async enqueueInterviewJob(
    userId: string,
    sessionId: string,
    questionId: string,
    answerText: string
  ): Promise<IJobExecutionDocument> {
    const jobId = randomUUID();
    const trace = await JobExecutionModel.create({
      userId,
      queueName: 'interview',
      jobId,
      status: 'PENDING',
    });

    const queue = QueueFactory.getQueue('interview');
    await queue.add(
      'evaluate',
      { userId, sessionId, questionId, answerText },
      { jobId, priority: JOB_PRIORITIES.HIGH }
    );

    logger.info(`JobService: Enqueued interview job ${jobId} for user ${userId}`);
    return trace;
  }

  /**
   * Enqueues an analytics calculation job.
   */
  async enqueueAnalyticsJob(userId: string): Promise<IJobExecutionDocument> {
    const jobId = randomUUID();
    const trace = await JobExecutionModel.create({
      userId,
      queueName: 'analytics',
      jobId,
      status: 'PENDING',
    });

    const queue = QueueFactory.getQueue('analytics');
    await queue.add(
      'calculate',
      { userId },
      { jobId, priority: JOB_PRIORITIES.MEDIUM }
    );

    logger.info(`JobService: Enqueued analytics job ${jobId} for user ${userId}`);
    return trace;
  }

  /**
   * Enqueues a report generation job.
   */
  async enqueueReportJob(
    userId: string,
    sessionId?: string,
    type: 'html' | 'pdf' = 'html'
  ): Promise<IJobExecutionDocument> {
    const jobId = randomUUID();
    const trace = await JobExecutionModel.create({
      userId,
      queueName: 'report',
      jobId,
      status: 'PENDING',
    });

    const queue = QueueFactory.getQueue('report');
    await queue.add(
      'generate',
      { userId, sessionId, type },
      { jobId, priority: JOB_PRIORITIES.LOW }
    );

    logger.info(`JobService: Enqueued report job ${jobId} for user ${userId}`);
    return trace;
  }

  /**
   * Enqueues a transactional email dispatch job.
   */
  async enqueueEmailJob(
    userId: string,
    email: string,
    subject: string,
    body: string
  ): Promise<IJobExecutionDocument> {
    const jobId = randomUUID();
    const trace = await JobExecutionModel.create({
      userId,
      queueName: 'email',
      jobId,
      status: 'PENDING',
    });

    const queue = QueueFactory.getQueue('email');
    await queue.add(
      'send',
      { userId, email, subject, body },
      { jobId, priority: JOB_PRIORITIES.LOW }
    );

    logger.info(`JobService: Enqueued email job ${jobId} for user ${userId}`);
    return trace;
  }

  /**
   * Fetches the database execution trace of a job.
   */
  async getJobExecution(jobId: string): Promise<IJobExecutionDocument | null> {
    return JobExecutionModel.findOne({ jobId });
  }

  /**
   * Fetches current in-memory status of a job from the BullMQ queue broker directly.
   */
  async getJobStatusFromQueue(queueName: string, jobId: string): Promise<any> {
    try {
      const queue = QueueFactory.getQueue(queueName);
      const job = await queue.getJob(jobId);
      if (!job) {
        return null;
      }
      const state = await job.getState();
      const progress = job.progress;
      const failedReason = job.failedReason;
      
      return {
        jobId,
        queueName,
        state,
        progress,
        failedReason,
        attemptsMade: job.attemptsMade,
        timestamp: job.timestamp,
        processedOn: job.processedOn,
        finishedOn: job.finishedOn,
      };
    } catch (err) {
      logger.error(`JobService: Failed to retrieve status from queue ${queueName} for job ${jobId}`, err);
      return null;
    }
  }

  /**
   * Retrieves all job execution history records for a user.
   */
  async getUserJobHistory(userId: string): Promise<IJobExecutionDocument[]> {
    return JobExecutionModel.find({ userId }).sort({ createdAt: -1 });
  }
}

export const jobService = new JobService();
export default jobService;
