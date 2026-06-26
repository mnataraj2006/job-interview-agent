import Redis, { RedisOptions } from 'ioredis';
import { logger } from '../utils/logger';
import { config } from './env.config';

export const getRedisConnectionOptions = (): RedisOptions => {
  // If REDIS_URL is provided, we can pass it, but options are also merged.
  // Note: maxRetriesPerRequest MUST be set to null for BullMQ to avoid connection crash
  return {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy(times) {
      const delay = Math.min(times * 100, 3000);
      logger.info(`Redis: Reconnecting in ${delay}ms (attempt ${times})...`);
      return delay;
    },
  };
};

let redisInstance: Redis | null = null;

export const getRedisInstance = (): Redis => {
  if (!redisInstance) {
    const url = config.REDIS_URL || 'redis://127.0.0.1:6379';
    logger.info(`Redis: Initializing connection to ${url}`);
    
    redisInstance = new Redis(url, getRedisConnectionOptions());
    
    redisInstance.on('connect', () => {
      logger.info('Redis: Connection established successfully.');
    });

    redisInstance.on('ready', () => {
      logger.info('Redis: Client ready to receive commands.');
    });

    redisInstance.on('error', (err) => {
      logger.error('Redis: Connection error:', err);
    });

    redisInstance.on('close', () => {
      logger.warn('Redis: Connection closed.');
    });
  }
  return redisInstance;
};

export const checkRedisHealth = async (): Promise<boolean> => {
  try {
    const client = getRedisInstance();
    const ping = await client.ping();
    return ping === 'PONG';
  } catch (err) {
    logger.error('Redis: Health check failed:', err);
    return false;
  }
};

export const closeRedisConnection = async (): Promise<void> => {
  if (redisInstance) {
    logger.info('Redis: Closing connection...');
    await redisInstance.quit();
    redisInstance = null;
    logger.info('Redis: Connection closed successfully.');
  }
};
export { Redis };
export default getRedisInstance;
