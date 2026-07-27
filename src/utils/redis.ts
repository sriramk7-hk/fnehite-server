import { createClient, RedisClientType } from 'redis';
import { logger } from './logger';

const redisClient: RedisClientType = createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379'
});

redisClient.on('error', (err) => logger.error("Redis Client Error", err));

export const connectRedis = async () => {
    if (!redisClient.isOpen) {
        await redisClient.connect();
        logger.info('Connected to Redis successfully')
    }
};

export default redisClient;