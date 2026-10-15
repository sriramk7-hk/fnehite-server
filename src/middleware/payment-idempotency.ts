import { PAYMENT_OPERATION_STATE } from '../enums/transaction';
import type { NextFunction, Request, Response } from 'express';
import { createHash } from 'node:crypto';
import { investmentContext } from '../logic/investment-context';
import PaymentOperation from '../models/payment-operation';
import { AppError } from '../utils/error-handler';

function canonical(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
    if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
    return JSON.stringify(value) ?? 'null';
}

/** A timed-out mutation remains uncertain: only the original result may be replayed. */
export async function PaymentIdempotency(req: Request, res: Response, next: NextFunction) {
    try {
        const key = req.header('Idempotency-Key');
        if (!key || key.length > 160) throw new AppError('A valid Idempotency-Key is required', 400);
        const fingerprint = createHash('sha256').update(canonical(req.body)).digest('hex');
        const id = createHash('sha256').update(`${(req.user as any)?.userInfoId}:${req.path}:${key}`).digest('hex');
        try { await PaymentOperation.create({ _id: id, fingerprint, requestBody: req.body, route: req.path, userId: String((req.user as any)?.userInfoId), sourceReference: id.slice(0, 32) }); }
        catch (error: any) {
            if (error.code !== 11000) throw error;
            const existing = await PaymentOperation.findById(id);
            if (existing?.fingerprint !== fingerprint) throw new AppError('Request key was used for different details', 409);
            if (existing.state === PAYMENT_OPERATION_STATE.COMPLETE) return res.status(existing.statusCode || 200).send(existing.result);
            throw new AppError('Your previous request is still being verified. Check your orders before trying again.', 409);
        }
        res.locals.paymentOperationId = id;
        const send = res.send.bind(res);
        let intercepted = false;
        res.send = ((body: unknown) => {
            if (intercepted) return send(body);
            intercepted = true;
            const statusCode = res.statusCode;
            void PaymentOperation.updateOne({ _id: id }, {
                $set: {
                    state: statusCode < 500 && !(body as { requiresVerification?: boolean })?.requiresVerification ? PAYMENT_OPERATION_STATE.COMPLETE : PAYMENT_OPERATION_STATE.UNCERTAIN, statusCode, result: body,
                }
            }).then(() => send(body)).catch(() => {
                res.statusCode = 503;
                send({ message: 'Result persistence is delayed. Check your orders before trying again.' });
            });
            return res;
        }) as Response['send'];
        investmentContext.run({ operationId: id }, next);
    } catch (error) { next(error); }
}
