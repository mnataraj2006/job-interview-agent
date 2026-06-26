import { connectDatabase } from './config/database.config';
import { WorkerManager } from './workers';
import { jobService } from './services/job.service';
import { logger } from './utils/logger';
import { closeRedisConnection } from './config/redis.config';
import { QueueFactory } from './config/bullmq.config';

const startWorker = async () => {
  logger.info('Worker Process: Starting database connection...');
  await connectDatabase();

  // Initialize BullMQ queues
  jobService.initializeQueues();

  // Start background worker loops
  WorkerManager.startAll();
  logger.info('🚀 CareerPilot Worker process started successfully and listening for jobs.');

  // Graceful shutdown handlers
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received. Starting graceful worker shutdown...`);
    
    // Stop workers
    await WorkerManager.stopAll();

    // Close queues
    await QueueFactory.closeAllQueues();

    // Close Redis
    await closeRedisConnection();

    // Close database connection
    const { closeDatabaseConnection } = await import('./config/database.config');
    await closeDatabaseConnection();
    
    logger.info('Worker Process: Shutdown completed.');
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startWorker().catch((err) => {
  logger.error('Failed to start worker process:', err);
  process.exit(1);
});
