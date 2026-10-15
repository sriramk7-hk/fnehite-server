import { PAYMENT_EVENT_STATE, CHECKOUT_GROUP_KIND, MANDATE_STATUS, PROVIDER_MANDATE_STATUS, TRANSACTION_PLAN_STATUS } from '../enums/transaction';
import type { NextFunction, Request, Response } from 'express';
import PaymentEvent from '../models/payment-event';
import MandateModel from '../models/transactionmasters/mandatemaster';
import OrderModel from '../models/transactionmasters/ordermaster';
import PaymentModel from '../models/transactionmasters/paymentsmaster';
import { FintechPrimitivesServiceClient } from '../utils/axios';
import { AppError } from '../utils/error-handler';
import { logger } from '../utils/logger';
import { applyPaymentSnapshot } from './payment-lifecycle';
import { recoverProviderOrder } from './provider-recovery';
import { applyPurchaseSnapshot } from './purchase-effects';

export async function ReceivePaymentEvent(req: Request, res: Response, next: NextFunction) {
    try {
        const { id, type, data } = req.body;
        if (!id || typeof type !== 'string' || !data?.object?.id) throw new AppError('Invalid webhook payload', 400);
        try { await PaymentEvent.create({ _id: String(id), type, payload: req.body }); }
        catch (error: any) { if (error.code !== 11000) throw error; }
        res.status(202).send({ received: true });
        void processPaymentEvents().catch(() => logger.error('Payment event dispatch failed'));
    } catch (error) { next(error); }
}

export async function applyPlanSnapshot(remote: any) {
    if (!remote.id || !Object.values(TRANSACTION_PLAN_STATUS).includes(remote.state)) throw new Error('Invalid provider plan snapshot');
    if (!await OrderModel.exists({ mfPurchasePlanReferenceId: remote.id })) await recoverProviderOrder(remote, CHECKOUT_GROUP_KIND.SIP);
    const result = await OrderModel.updateOne({ mfPurchasePlanReferenceId: remote.id }, {
        $set: {
            ...([TRANSACTION_PLAN_STATUS.CONFIRMED, TRANSACTION_PLAN_STATUS.SUBMITTED, TRANSACTION_PLAN_STATUS.ACTIVE, TRANSACTION_PLAN_STATUS.COMPLETED].some(value => value === (remote.state)) ? { isConsentUpdated: true } : {}),
            transactionPlanStatus: remote.state, 'sipDetails.isActive': remote.state === TRANSACTION_PLAN_STATUS.ACTIVE,
            'sipDetails.autoGenerateInstallments': remote.auto_generate_installments,
            'sipDetails.nextInstallmentDate': remote.next_installment_date,
            'sipDetails.startDate': remote.start_date, 'sipDetails.endDate': remote.end_date,
            'sipDetails.installmentDay': remote.installment_day,
            ...(Number.isFinite(remote.remaining_installments) && Number.isFinite(remote.number_of_installments) ?
                { 'sipDetails.filledInstallments': remote.number_of_installments - remote.remaining_installments } : {}),
        }
    });
    if (!result.matchedCount) throw new Error('Plan has not synchronized yet');
}

export async function synchronizeMandate(mandate: any) {
    const { data } = await FintechPrimitivesServiceClient.get(`/api/pg/mandates/${mandate.mandateOldReferenceId}`);
    const remoteStatus = String(data.mandate_status || data.status || '').toLowerCase();
    const status = remoteStatus === PROVIDER_MANDATE_STATUS.APPROVED ? MANDATE_STATUS.ACTIVE : [PROVIDER_MANDATE_STATUS.CANCELLED, PROVIDER_MANDATE_STATUS.REJECTED].some(value => value === (remoteStatus)) ? MANDATE_STATUS.INACTIVE : MANDATE_STATUS.PENDING_AUTH;
    if (!remoteStatus) throw new Error('Provider did not return a mandate status');
    const updated = await MandateModel.findByIdAndUpdate(mandate._id, { $set: { status, providerStatus: remoteStatus, lastVerifiedAt: new Date() } }, { new: true }).populate('bankAccountId');
    if (!updated) throw new Error('Mandate has not synchronized yet');
    return updated;
}

export async function processPaymentEvents() {
    for (let i = 0; i < 25; i++) {
        const event = await PaymentEvent.findOneAndUpdate({
            state: { $ne: PAYMENT_EVENT_STATE.COMPLETE }, nextAttemptAt: { $lte: new Date() },
            $or: [{ leaseUntil: null }, { leaseUntil: { $lt: new Date() } }],
        }, { $set: { state: PAYMENT_EVENT_STATE.PROCESSING, leaseUntil: new Date(Date.now() + 120000) }, $inc: { attempts: 1 } },
            { new: true, sort: { nextAttemptAt: 1 } });
        if (!event) return;
        try {
            const object = event.payload.data.object;
            // Fetch current authoritative state, rather than applying an out-of-order notification.
            if (event.type.startsWith('payment.')) {
                const payment = await PaymentModel.findOne({ paymentMasterId: object.id });
                if (!payment) throw new Error('Payment has not synchronized yet');
                const { data } = await FintechPrimitivesServiceClient.get(`/api/pg/payments/${object.id}`);
                if (!await applyPaymentSnapshot(payment, data)) throw new Error('Payment has not synchronized yet');
            } else if (event.type.startsWith('mf_purchase.')) {
                const { data } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases/${object.id}`);
                await applyPurchaseSnapshot(data);
            } else if (event.type.startsWith('mf_purchase_plan.')) {
                const { data } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchase_plans/${object.id}`);
                await applyPlanSnapshot(data);
            } else if (event.type.startsWith('mandate.')) {
                const mandate = await MandateModel.findOne({ mandateOldReferenceId: object.id });
                if (!mandate) throw new Error('Mandate has not synchronized yet');
                await synchronizeMandate(mandate);
            } else throw new Error('Unsupported payment lifecycle event');
            await PaymentEvent.updateOne({ _id: event._id }, { $set: { state: PAYMENT_EVENT_STATE.COMPLETE }, $unset: { leaseUntil: 1, lastError: 1 } });
        } catch (error: any) {
            await PaymentEvent.updateOne({ _id: event._id }, {
                $set: {
                    state: PAYMENT_EVENT_STATE.PENDING, lastError: error.message,
                    nextAttemptAt: new Date(Date.now() + Math.min(3600000, 1000 * 2 ** Math.min(event.attempts || 1, 12))),
                }, $unset: { leaseUntil: 1 }
            });
            logger.warn('Payment event awaiting reconciliation', { eventId: event._id, attempts: event.attempts });
        }
    }
}
