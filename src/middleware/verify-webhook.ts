import type { NextFunction, Request, Response } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import fintechPrimitives from '../constants/fintech-primitives';
import { AppError } from '../utils/error-handler';

export const VerifyFPSignatureWebhook = (req: Request, _res: Response, next: NextFunction) => {
    if (fintechPrimitives.VERIFY_WEBHOOK_SIGNATURE === false) return next();

    const secret = process.env.FP_HMAC_KEY;
    if (!secret) return next(new AppError('Webhook verification is not configured', 503));
    const signature = req.header('FP-Signature')?.split(':')[1];
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) return next(new AppError('Missing webhook signature', 401));
    const expected = createHmac('sha256', secret).update(rawBody).digest();
    const received = Buffer.from(signature, 'base64');
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
        return next(new AppError('Invalid webhook signature', 401));
    }
    next();
};
