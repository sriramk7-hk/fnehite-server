import { CHECKOUT_GROUP_KIND, CHECKOUT_GROUP_STATE, PAYMENT_OPERATION_STATE, PAYMENT_STATUS, ORDER_STATUS, MANDATE_STATUS, COLLECTION_OUTCOME, TRANSACTION_PLAN_STATUS } from '../enums/transaction';

import { persistCheckoutItems } from '../logic/batch-checkout';
import { TransformRawMandateData } from '../logic/investors';
import { FinalizeLocalOrderRecords } from '../logic/mutualfunds';
import { applyPlanSnapshot, processPaymentEvents, synchronizeMandate } from '../logic/payment-events';
import { reconcilePayment } from '../logic/payment-lifecycle';
import { collectionOutcome } from '../logic/payment-state';
import { resumePurchaseRetry } from '../logic/payment-retry';
import { recoverUncertainInvestments } from '../logic/provider-recovery';
import { applyPurchaseSnapshot } from '../logic/purchase-effects';
import { FinalizeLocalSIPRecords } from '../logic/purchase-plan';
import CheckoutGroup from '../models/checkout-group';
import PaymentOperation from '../models/payment-operation';
import MandateModel from '../models/transactionmasters/mandatemaster';
import OrderModel from '../models/transactionmasters/ordermaster';
import PaymentModel from '../models/transactionmasters/paymentsmaster';
import TransactionModel from '../models/transactionmasters/transactionmaster';
import { FintechPrimitivesServiceClient } from '../utils/axios';
import { logger } from '../utils/logger';
import { updateMFOrder } from '../utils/purchases/mfpurchases';

let running = false;
export async function reconcileOutstandingPayments() {
    if (running) return;
    running = true;
    try {
        const operations = await PaymentOperation.find({ state: { $ne: PAYMENT_OPERATION_STATE.COMPLETE }, 'providerResponse.remote.id': { $exists: true } }).limit(25);
        for (const operation of operations) {
            try {
                const journal = operation.providerResponse;
                if (journal.kind === 'MANDATE') {
                    await MandateModel.updateOne({ _id: journal.mandateId }, { $set: { mandateOldReferenceId: journal.remote.id, mandateReferenceId: journal.remote.mandate_ref } });
                    const mandate = await MandateModel.findById(journal.mandateId).populate('bankAccountId');
                    await PaymentOperation.updateOne({ _id: operation._id }, { $set: { state: PAYMENT_OPERATION_STATE.COMPLETE, statusCode: 200, result: { message: 'success', mandate: TransformRawMandateData(mandate) } } });
                    continue;
                }
                const result = journal.kind === CHECKOUT_GROUP_KIND.SIP ? await FinalizeLocalSIPRecords(journal.remote, journal.metadata)
                    : await FinalizeLocalOrderRecords(journal.remote, journal.metadata);
                await PaymentOperation.updateOne({ _id: operation._id }, { $set: { state: PAYMENT_OPERATION_STATE.COMPLETE, statusCode: 201, result: { status: 'success', ...result } } });
            } catch { logger.warn('Investment journal replay pending', { operationId: operation._id }); }
        }
        const retries = await PaymentOperation.find({ route: 'internal:purchase-retry', state: { $ne: PAYMENT_OPERATION_STATE.COMPLETE } }).limit(25);
        for (const retry of retries) {
            try { await resumePurchaseRetry(retry._id); }
            catch { logger.warn('Purchase retry awaiting reconciliation', { operationId: retry._id }); }
        }
        const groups = await CheckoutGroup.find({ state: CHECKOUT_GROUP_STATE.UNCERTAIN, providerResponse: { $ne: null } }).limit(25);
        for (const group of groups) {
            try { await persistCheckoutItems(group); }
            catch { logger.warn('Checkout reconciliation pending', { groupId: group._id }); }
        }
        await processPaymentEvents();
        await recoverUncertainInvestments();
        const mandates = await MandateModel.find({ status: MANDATE_STATUS.PENDING_AUTH, mandateOldReferenceId: { $ne: null } }).sort({ lastVerifiedAt: 1 }).limit(25);
        for (const mandate of mandates) {
            try { await synchronizeMandate(mandate); }
            catch { logger.warn('Mandate verification will retry', { mandateId: String(mandate._id) }); }
        }
        const payments = await PaymentModel.find({ nextReconcileAt: { $not: { $gt: new Date() } }, $or: [{ status: { $nin: [PAYMENT_STATUS.APPROVED, PAYMENT_STATUS.FAILED, PAYMENT_STATUS.REJECTED] } }, { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } }] })
            .sort({ lastVerifiedAt: 1 }).limit(50);
        for (const payment of payments) {
            try {
                if (!payment.paymentMasterId) {
                    const operation = await PaymentOperation.findById(payment.operationId || `payment:${payment.uniqueBundleOrderId || payment.orderId}`);
                    let remote = operation?.providerResponse;
                    if (!remote?.id && payment.providerOrderIds.length) {
                        const { data } = await FintechPrimitivesServiceClient.get('/api/pg/payments', {
                            params: {
                                amc_order_ids: payment.providerOrderIds.join(','), size: 100,
                            }
                        });
                        const candidates = (data.payments || []).filter((item: any) =>
                            item.amc_order_ids?.length === payment.providerOrderIds.length &&
                            item.amc_order_ids.every((id: number) => payment.providerOrderIds.includes(id)) &&
                            new Date(item.created_at).getTime() >= payment.createdAt.getTime() - 60000);
                        if (candidates.length === 1) remote = candidates[0];
                    }
                    if (remote?.id) {
                        await PaymentModel.updateOne({ _id: payment._id }, {
                            $set: {
                                paymentMasterId: remote.id, tokenUrl: remote.token_url, status: String(remote.status || PAYMENT_STATUS.PENDING).toLowerCase(),
                            }
                        });
                    } else {
                        logger.warn('Payment requires provider lookup before retry', { attemptId: String(payment._id) });
                    }
                    continue;
                }
                const verifiedPayment = await reconcilePayment(payment);
                const collected = collectionOutcome(verifiedPayment?.status, verifiedPayment?.paymentMethod) === COLLECTION_OUTCOME.RECEIVED;
                const transactions = await TransactionModel.find({ paymentId: payment._id });
                for (const tx of transactions) {
                    try {
                        const { data } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases/${tx.mfPurchaseReferenceId}`);
                        const order = await OrderModel.findById(tx.orderId);
                        if (data.state === ORDER_STATUS.PENDING && order?.isConsentUpdated && collected) {
                            await updateMFOrder({ id: data.id, state: ORDER_STATUS.CONFIRMED });
                        }
                        await applyPurchaseSnapshot(data);
                    } catch {
                        // One unavailable fund must not block the remaining cart/portfolio children.
                        logger.warn('Purchase reconciliation will retry', { transactionId: String(tx._id) });
                    }
                }
            } catch {
                logger.warn('Payment reconciliation will retry', { attemptId: String(payment._id) });
            } finally {
                await PaymentModel.updateOne({ _id: payment._id }, { $set: { nextReconcileAt: new Date(Date.now() + 60000) } });
            }
        }
        // Review and consent must also progress when no payment exists yet.
        const reviewing = await OrderModel.find({ status: ORDER_STATUS.UNDER_REVIEW }).limit(25);
        for (const order of reviewing) {
            const tx = await TransactionModel.findOne({ orderId: order._id });
            if (!tx?.mfPurchaseReferenceId) continue;
            try {
                const { data } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases/${tx.mfPurchaseReferenceId}`);
                await applyPurchaseSnapshot(data);
            } catch { logger.warn('Purchase review pending', { orderId: String(order._id) }); }
        }
    } finally { running = false; }
}

export async function synchronizeSIP(planId: string) {
    const { data: plan } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchase_plans/${planId}`);
    await applyPlanSnapshot(plan);
    if (plan.auto_generate_installments === false && plan.state === TRANSACTION_PLAN_STATUS.ACTIVE) logger.warn('Manual SIP requires an explicit installment schedule', { planId });
    // FP owns automatic generation; this function never submits an installment.
    const { data } = await FintechPrimitivesServiceClient.get('/v2/mf_purchases', { params: { plan: planId } });
    const purchases = Array.isArray(data) ? data : data.data || [];
    for (const purchase of purchases) {
        try { await applyPurchaseSnapshot({ ...purchase, plan: planId }); }
        catch { logger.warn('SIP installment reconciliation will retry', { planId, purchaseId: purchase.id }); }
    }
    // FP lists at most 100 latest purchases. Older installments are retained locally and
    // recovered through the durable event inbox; do not invent unsupported pagination.
    if (purchases.length === 100) logger.warn('SIP history reached provider listing limit', { planId });
}
