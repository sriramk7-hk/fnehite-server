import { Request, Response, NextFunction } from 'express';
import redisClient from '../utils/redis';
import constants from '../constants'
import { logger } from "../utils/logger"

export const cacheMiddleware = (duration: number) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        const key = `${constants.REDIS_CACHE_KEY_HEADER.REQUEST_CACHE}${req.originalUrl}`;

        try {
            const cachedData = await redisClient.get(key);
            if (cachedData) {
                res.status(200).json(JSON.parse(cachedData));
                return;
            }

            const originalSend = res.json;
            res.json = (body) => {
                redisClient.setEx(key, duration, JSON.stringify(body));
                return originalSend.call(res, body);
            };

            next();
        } catch (error) {
            logger.error('Cache Middleware Error:', error);
            next();
        }
    };
};