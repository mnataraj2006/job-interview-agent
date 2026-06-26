import { Queue, QueueOptions, JobsOptions } from 'bullmq';
import { getRedisInstance } from './redis.config';
import { logger } from '../utils/logger';

export const DEFAULT_JOBS_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: {
    type: 'exponential',
    delay: 1000, // Exponential backoff starting at 1s (1s, 2s, 4s, 8s, 16s)
  },
  removeOnComplete: { age: 24 * 3600, count: 100 }, // Keep completed jobs for 24 hours max 100
  removeOnFail: { age: 7 * 24 * 3600, count: 500 }, // Keep failed jobs for 7 days max 500
};

export class QueueFactory {
  private static queues: Map<string, Queue> = new Map();

  /**
   * Creates or returns an existing BullMQ queue configured with Redis and default options.
   */
  static createQueue(name: string, customOptions?: QueueOptions): Queue {
    if (this.queues.has(name)) {
      return this.queues.get(name)!;
    }

    logger.info(`BullMQ: Initializing queue '${name}'`);

    const connection = getRedisInstance();
    const queue = new Queue(name, {
      connection: connection as any,
      defaultJobOptions: {
        ...DEFAULT_JOBS_OPTIONS,
        ...customOptions?.defaultJobOptions,
      },
      ...customOptions,
    });

    this.queues.set(name, queue);
    return queue;
  }

  /**
   * Retrieves an initialized queue by name.
   */
  static getQueue(name: string): Queue {
    const queue = this.queues.get(name);
    if (!queue) {
      throw new Error(`Queue '${name}' has not been initialized. Call createQueue first.`);
    }
    return queue;
  }

  /**
   * Returns all initialized queues.
   */
  static getAllQueues(): Queue[] {
    return Array.from(this.queues.values());
  }

  /**
   * Gracefully shuts down all initialized queues.
   */
  static async closeAllQueues(): Promise<void> {
    logger.info('BullMQ: Shutting down all queues...');
    for (const [name, queue] of this.queues.entries()) {
      await queue.close();
      logger.info(`BullMQ: Queue '${name}' shut down.`);
    }
    this.queues.clear();
  }
}
