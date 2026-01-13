/**
 * Voice AI Sales Agent - Redis Client
 * 
 * Redis connection and operations
 */

import Redis from 'ioredis';
import { config } from '../../config';

let redisClient: Redis | null = null;

/**
 * Get or create Redis client
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    const url = new URL(config.redis.url);
    console.log('Redis Config Debug:', {
      host: url.hostname,
      port: url.port,
      username: config.redis.username,
      hasPassword: !!config.redis.password,
      passwordLength: config.redis.password?.length,
      urlHasAuth: !!url.password || !!url.username
    });

    redisClient = new Redis(config.redis.url, {
      username: config.redis.username,
      password: config.redis.password,
      maxRetriesPerRequest: 1,
      connectTimeout: 5000,
      retryStrategy: (times) => {
        console.error(`Redis connection attempt ${times}`);
        return times > 3 ? null : Math.min(100 * times, 5000);
      },
    });

    redisClient.on('connect', () => {
      console.log('Redis: Connected');
    });

    redisClient.on('error', (error) => {
      console.error('Redis: Error:', error.message);
    });

    redisClient.on('close', () => {
      console.log('Redis: Connection closed');
    });
  }

  return redisClient;
}

/**
 * Connect to Redis
 */
export async function connectRedis(): Promise<Redis> {
  const client = getRedisClient();
  await client.connect();
  return client;
}

/**
 * Disconnect from Redis
 */
export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

/**
 * Check Redis health
 */
export async function checkRedisHealth(): Promise<boolean> {
  try {
    const client = getRedisClient();
    const result = await client.ping();
    return result === 'PONG';
  } catch (error) {
    console.error('Redis: Health check failed:', error);
    return false;
  }
}

export default getRedisClient;
