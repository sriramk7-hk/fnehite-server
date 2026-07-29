import express from 'express';
import bcrypt from 'bcrypt';
import HttpStatus from 'http-status';
import { z } from 'zod';
import redisClient from '../utils/redis';
import { AppError } from '../utils/error-handler';
import { emailSender, ProviderError } from '../utils/email-sender';
import { smsSender } from '../utils/sms-sender';
import { SignContactVerificationToken, ContactTarget } from '../utils/token-generation';
import { logger } from '../utils/logger';
import constants from '../constants';

const CODE_TTL_SECONDS = 10 * 60;
const COOLDOWN_SECONDS = 30;
const HOURLY_LIMIT = 5;
const HOURLY_WINDOW_SECONDS = 60 * 60;
const DEV_BYPASS_CODE = '123456';

const codeKey = (target: ContactTarget, value: string) => `otp:code:${target}:${value.toLowerCase()}`;
const cooldownKey = (target: ContactTarget, value: string) => `otp:cooldown:${target}:${value.toLowerCase()}`;
const hourKey = (target: ContactTarget, value: string) => `otp:hourly:${target}:${value.toLowerCase()}`;

const isDev = () => process.env.NODE_ENV !== constants.PRODUCTION && false;

const generateCode = (): string => {
    const n = Math.floor(Math.random() * 1_000_000);
    return n.toString().padStart(6, '0');
};

const SendSchema = z.object({
    target: z.enum(['email', 'phone']),
    value: z.string().min(1),
    isd: z.string().optional(),
});

const VerifySchema = z.object({
    target: z.enum(['email', 'phone']),
    value: z.string().min(1),
    isd: z.string().optional(),
    code: z.string().length(6),
});

const SendOtp = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parsed = SendSchema.safeParse(req.body);
    if (!parsed.success) {
        next(new AppError('Invalid request', HttpStatus.BAD_REQUEST));
        return;
    }
    const { target, value, isd } = parsed.data;

    if (target === 'phone' && isd && isd !== '+91') {
        next(new AppError('Only Indian numbers (+91) are supported for SMS OTP', HttpStatus.BAD_REQUEST));
        return;
    }

    const cKey = cooldownKey(target, value);
    if (await redisClient.get(cKey)) {
        next(new AppError('Please wait before requesting another code', HttpStatus.TOO_MANY_REQUESTS));
        return;
    }

    const hKey = hourKey(target, value);
    const hourCount = await redisClient.incr(hKey);
    if (hourCount === 1) {
        await redisClient.expire(hKey, HOURLY_WINDOW_SECONDS);
    }
    if (hourCount > HOURLY_LIMIT) {
        next(new AppError('Too many requests. Try again later.', HttpStatus.TOO_MANY_REQUESTS));
        return;
    }

    const code = generateCode();
    const codeHash = await bcrypt.hash(code, 8);
    await redisClient.set(codeKey(target, value), codeHash, { EX: CODE_TTL_SECONDS });
    await redisClient.set(cKey, '1', { EX: COOLDOWN_SECONDS });

    try {
        if (isDev()) {
            logger.info(`[dev] OTP for ${target} ${value}: ${code} (accepted: ${DEV_BYPASS_CODE})`);
        } else if (target === 'email') {
            await emailSender.send({
                to: value,
                subject: 'Your FINHITE verification code',
                html: `<p>Your FINHITE verification code is <b>${code}</b>. It expires in 10 minutes.</p>`,
                text: `Your FINHITE verification code is ${code}. It expires in 10 minutes.`,
            });
        } else {
            await smsSender.send({
                phone: value,
                code,
                body: `FINHITE code: ${code} (valid 10 min)`,
            });
        }
    } catch (err) {
        if (err instanceof ProviderError) {
            next(new AppError('Delivery failed. Try again shortly.', HttpStatus.BAD_GATEWAY));
            return;
        }
        next(err);
        return;
    }

    res.status(HttpStatus.OK).send({
        message: constants.SUCCESS,
        success: true,
        expiresInSeconds: CODE_TTL_SECONDS,
        cooldownSeconds: COOLDOWN_SECONDS,
    });
};

const VerifyOtp = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parsed = VerifySchema.safeParse(req.body);
    if (!parsed.success) {
        next(new AppError('Invalid request', HttpStatus.BAD_REQUEST));
        return;
    }
    const { target, value, code } = parsed.data;

    if (isDev() && code === DEV_BYPASS_CODE) {
        await redisClient.del(codeKey(target, value));
        const token = SignContactVerificationToken({ target, value });
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, verified: true, verificationToken: token });
        return;
    }

    const storedHash = await redisClient.get(codeKey(target, value));
    if (!storedHash) {
        next(new AppError('Code expired. Request a new one.', HttpStatus.BAD_REQUEST));
        return;
    }

    const ok = await bcrypt.compare(code, storedHash);
    if (!ok) {
        next(new AppError('Incorrect code', HttpStatus.BAD_REQUEST));
        return;
    }

    await redisClient.del(codeKey(target, value));
    const token = SignContactVerificationToken({ target, value });
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, verified: true, verificationToken: token });
};

export { SendOtp, VerifyOtp };
