import { Worker } from 'bullmq';
import { JobExecutionModel } from '../models/jobExecution.model';
import { logger } from '../utils/logger';

/**
 * Attaches standard lifecycle listeners to a BullMQ worker to trace execution stats in MongoDB.
 */
export const attachWorkerLifecycle = (worker: Worker) => {
  const queueName = worker.name;

  worker.on('active', async (job) => {
    logger.info(`Worker [${queueName}]: Job ${job.id} is now ACTIVE`);
    try {
      await JobExecutionModel.findOneAndUpdate(
        { jobId: job.id },
        {
          status: 'PROCESSING',
          startedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    } catch (err) {
      logger.error(`Worker [${queueName}]: Failed to update database status to PROCESSING for job ${job.id}`, err);
    }
  });

  worker.on('completed', async (job, result) => {
    logger.info(`Worker [${queueName}]: Job ${job.id} COMPLETED`);
    try {
      const startedAt = job.processedOn ? new Date(job.processedOn) : new Date();
      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();

      await JobExecutionModel.findOneAndUpdate(
        { jobId: job.id },
        {
          status: 'COMPLETED',
          completedAt,
          duration,
          result,
        }
      );
    } catch (err) {
      logger.error(`Worker [${queueName}]: Failed to update database status to COMPLETED for job ${job.id}`, err);
    }
  });

  worker.on('failed', async (job, error) => {
    logger.error(`Worker [${queueName}]: Job ${job?.id} FAILED:`, error);
    try {
      if (job) {
        const startedAt = job.processedOn ? new Date(job.processedOn) : new Date();
        const completedAt = new Date();
        const duration = completedAt.getTime() - startedAt.getTime();

        await JobExecutionModel.findOneAndUpdate(
          { jobId: job.id },
          {
            status: 'FAILED',
            completedAt,
            duration,
            error: {
              message: error.message,
              stack: error.stack,
            },
          }
        );
      }
    } catch (err) {
      logger.error(`Worker [${queueName}]: Failed to update database status to FAILED for job ${job?.id}`, err);
    }
  });

  worker.on('error', (err) => {
    logger.error(`Worker [${queueName}]: General worker error:`, err);
  });
};
