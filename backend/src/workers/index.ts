import { Worker } from 'bullmq';
import { getRedisInstance } from '../config/redis.config';
import { resumeProcessor } from '../processors/resumeProcessor';
import { interviewProcessor } from '../processors/interviewProcessor';
import { analyticsProcessor } from '../processors/analyticsProcessor';
import { reportProcessor } from '../processors/reportProcessor';
import { emailProcessor } from '../processors/emailProcessor';
import { attachWorkerLifecycle } from './workerLifecycle';
import { logger } from '../utils/logger';

export class WorkerManager {
  private static workers: Worker[] = [];

  /**
   * Initializes and starts all background workers.
   */
  static startAll(): void {
    if (this.workers.length > 0) {
      logger.warn('BullMQ: Workers have already been started.');
      return;
    }

    logger.info('BullMQ: Starting background workers...');
    const connection = getRedisInstance() as any;

    // Instantiate workers with appropriate concurrency configurations
    const resumeWorker = new Worker('resume', resumeProcessor, { 
      connection, 
      concurrency: 2 
    });

    const interviewWorker = new Worker('interview', interviewProcessor, { 
      connection, 
      concurrency: 5 
    });

    const analyticsWorker = new Worker('analytics', analyticsProcessor, { 
      connection, 
      concurrency: 2 
    });

    const reportWorker = new Worker('report', reportProcessor, { 
      connection, 
      concurrency: 2 
    });

    const emailWorker = new Worker('email', emailProcessor, { 
      connection, 
      concurrency: 10 
    });

    this.workers = [
      resumeWorker,
      interviewWorker,
      analyticsWorker,
      reportWorker,
      emailWorker
    ];

    // Attach lifecycle tracing listeners to all workers
    for (const worker of this.workers) {
      attachWorkerLifecycle(worker);
    }

    logger.info(`BullMQ: Successfully started ${this.workers.length} background workers.`);
  }

  /**
   * Gracefully shuts down all workers.
   */
  static async stopAll(): Promise<void> {
    logger.info('BullMQ: Gracefully closing all workers...');
    for (const worker of this.workers) {
      try {
        await worker.close();
        logger.info(`BullMQ: Worker '${worker.name}' closed.`);
      } catch (err) {
        logger.error(`BullMQ: Error closing worker '${worker.name}':`, err);
      }
    }
    this.workers = [];
  }
}
