import Redis from 'ioredis';
import { config } from '../config/env.config';
import { logger } from './logger';

export class CacheService {
  private redis: Redis | null = null;
  private isRedisConnected = false;
  private fallbackCache = new Map<string, { value: any; expiresAt: number }>();
  private readonly maxInMemoryItems = 1000;

  constructor() {
    if (config.REDIS_URL) {
      logger.info('Initializing Redis Cache...');
      try {
        this.redis = new Redis(config.REDIS_URL, {
          maxRetriesPerRequest: 3,
          retryStrategy(times) {
            const delay = Math.min(times * 50, 2000);
            return delay;
          },
        });

        this.redis.on('connect', () => {
          this.isRedisConnected = true;
          logger.info('✅ Cache: Redis connected successfully');
        });

        this.redis.on('error', (err) => {
          this.isRedisConnected = false;
          logger.warn('⚠️ Cache: Redis connection failed. Falling back to in-memory cache.', err.message);
        });
      } catch (err) {
        logger.error('❌ Cache: Failed to initialize Redis client', err);
      }
    } else {
      logger.info('Cache: No REDIS_URL configured. Using in-memory cache.');
    }
  }

  /**
   * Get a value from the cache
   */
  async get<T>(key: string): Promise<T | null> {
    if (this.redis && this.isRedisConnected) {
      try {
        const value = await this.redis.get(key);
        return value ? (JSON.parse(value) as T) : null;
      } catch (err) {
        logger.error(`Cache: GET error for key ${key}`, err);
      }
    }

    // In-memory fallback
    const cached = this.fallbackCache.get(key);
    if (!cached) return null;

    if (Date.now() > cached.expiresAt) {
      this.fallbackCache.delete(key);
      return null;
    }

    return cached.value as T;
  }

  /**
   * Store a value in the cache with a Time-To-Live (TTL) in seconds
   */
  async set(key: string, value: any, ttlSeconds: number): Promise<void> {
    if (this.redis && this.isRedisConnected) {
      try {
        const serialized = JSON.stringify(value);
        await this.redis.set(key, serialized, 'EX', ttlSeconds);
        return;
      } catch (err) {
        logger.error(`Cache: SET error for key ${key}`, err);
      }
    }

    // In-memory fallback (prevent memory leak by capping size)
    if (this.fallbackCache.size >= this.maxInMemoryItems) {
      const keys = Array.from(this.fallbackCache.keys());
      const randomKey = keys[Math.floor(Math.random() * keys.length)];
      this.fallbackCache.delete(randomKey);
    }

    this.fallbackCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Delete a key from cache
   */
  async del(key: string): Promise<void> {
    if (this.redis && this.isRedisConnected) {
      try {
        await this.redis.del(key);
        return;
      } catch (err) {
        logger.error(`Cache: DEL error for key ${key}`, err);
      }
    }

    this.fallbackCache.delete(key);
  }

  /**
   * Clear all items in memory (primarily for testing)
   */
  clearAllInMemory(): void {
    this.fallbackCache.clear();
  }
}

export const cacheService = new CacheService();
