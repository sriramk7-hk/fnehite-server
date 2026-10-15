import type { PaymentSnapshot } from '../types/payment';
import { CHECKOUT_GROUP_STATE, PAYMENT_OPERATION_STATE, COLLECTION_OUTCOME, PURCHASE_OUTCOME, PAYMENT_ACTION, PAYMENT_STATUS, PAYMENT_METHODS, ORDER_STATUS, ORDER_TYPE, TRANSACTION_PLAN_STATUS, FAILURE_CODES, PAYMENT_ITEM_STATUS, type PaymentAction, type PaymentMethod } from '../enums/transaction';

import { randomUUID } from 'node:crypto';
import fintechPrimitives from '../constants/fintech-primitives';
import { loadPaymentOrders } from '../logic/payment-orders';
import CheckoutGroup from '../models/checkout-group';
import { getBankAccountByMasterId } from '../models/investormasters/bankaccountmaster';
import { getInvestmentAccountByInvestorProfile } from '../models/investormasters/investmentaccountmaster';
import PaymentOperation from '../models/payment-operation';
import PaymentModel from '../models/transactionmasters/paymentsmaster';
import TransactionModel from '../models/transactionmasters/transactionmaster';
import { FintechPrimitivesServiceClient } from '../utils/axios';
import { AppError } from '../utils/error-handler';
import { resolveExecutionInvestor } from './execution-investor';
import { applyPlanSnapshot } from './payment-events';
import { collectionOutcome, planOutcome, purchaseOutcome } from './payment-state';
import { applyPurchaseSnapshot } from './purchase-effects';

export async function applyPaymentSnapshot(payment: any, remote: any) {
    if (Number(remote.id) !== Number(payment.paymentMasterId)) throw new Error('Payment identity mismatch');
    const status = Object.values(PAYMENT_STATUS).find(value => value === String(remote.status || '').toLowerCase());
    if (!status) throw new Error('Provider did not return a recognized payment status');
    if (collectionOutcome(payment.status, payment.paymentMethod) === COLLECTION_OUTCOME.RECEIVED && [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.SUBMITTED].some(value => value === (status))) {
        return PaymentModel.findByIdAndUpdate(payment._id, { $set: { lastVerifiedAt: new Date() }, $unset: { verificationLeaseUntil: 1 } }, { new: true });
    }
    const received = collectionOutcome(status, payment.paymentMethod) === COLLECTION_OUTCOME.RECEIVED;
    const updated = await PaymentModel.findOneAndUpdate({ _id: payment._id, status: payment.status }, {
        $set: {
            status, lastVerifiedAt: new Date(), verificationLeaseUntil: null, errorCode: remote.failure_code || null,
            errorReason: remote.failed_reason || null, refundStatus: remote.refund_status || null,
            lateAuthorization: Boolean(remote.late_auth),
            // Legacy creation timestamps were incorrectly saved as paidAt. Clear only after provider verification.
            ...(!received && remote.debit_confirmed_at === null && !remote.late_auth && !remote.refund_status ? { paidAt: null } : {}),
            ...(received && !payment.paidAt ? { paidAt: new Date(remote.debit_confirmed_at || remote.success_at || Date.now()) } : {}),
        }
    }, { new: true });
    return updated || PaymentModel.findById(payment._id);
}

export async function reconcilePayment(payment: any, force = false) {
    if (!payment?.paymentMasterId) return payment;
    const cutoff = new Date(Date.now() - (force ? 3000 : 15000));
    // Claim a short lease atomically, so screen polling and the worker do not fan out provider calls.
    const claimed = await PaymentModel.findOneAndUpdate({
        _id: payment._id,
        $or: [{ lastVerifiedAt: { $lt: cutoff } }, { lastVerifiedAt: null }],
        verificationLeaseUntil: { $not: { $gt: new Date() } },
    }, { $set: { verificationLeaseUntil: new Date(Date.now() + 30000) } }, { new: true });
    if (!claimed) return PaymentModel.findById(payment._id);
    try {
        const response = await FintechPrimitivesServiceClient.get(`/api/pg/payments/${payment.paymentMasterId}`);
        return await applyPaymentSnapshot(claimed, response.data);
    } catch (error) {
        await PaymentModel.updateOne({ _id: payment._id }, { $unset: { verificationLeaseUntil: 1 } });
        throw error;
    }
}

export async function paymentSnapshot(orderId: string, refresh = false): Promise<PaymentSnapshot> {
    let orders = await loadPaymentOrders(orderId);
    const group = await CheckoutGroup.findById(orderId);
    if (!orders.length && !group) throw new AppError('Order not found', 404);
    if (!orders.length && group) return {
        orderId, investorId: String(group.investorId), investmentType: group.kind, bundleId: null, attemptId: null,
        collectionOutcome: COLLECTION_OUTCOME.NOT_STARTED, purchaseStatus: group.state === CHECKOUT_GROUP_STATE.UNCERTAIN || group.state === CHECKOUT_GROUP_STATE.CREATING ? PURCHASE_OUTCOME.UNRESOLVED : PURCHASE_OUTCOME.FAILED,
        allowedActions: [PAYMENT_ACTION.CHECK_STATUS, PAYMENT_ACTION.RETURN_TO_ORDERS], amount: 0, isConsentUpdated: false, isReviewCompleted: false,
        verificationPending: group.state === CHECKOUT_GROUP_STATE.UNCERTAIN || group.state === CHECKOUT_GROUP_STATE.CREATING, requiresReview: true,
        checkoutItems: group.items.map((item: any) => ({ sourceItemId: item.sourceItemId, isin: item.isin, amount: item.amount, orderId: null, errors: item.errors })),
        items: [], isPaymentPending: false, isPaymentFailed: false, isPaymentSuccess: false, isOrderSuccess: false, isOrderComplete: false,
        errorReason: null, lastVerifiedAt: null, rawPaymentStatus: null,
    };
    let verificationPending = false;
    if (refresh) {
        for (const order of orders) {
            try {
                if (order.orderType === ORDER_TYPE.SIP && order.mfPurchasePlanReferenceId) {
                    const { data } = await FintechPrimitivesServiceClient.get('/v2/mf_purchase_plans/' + order.mfPurchasePlanReferenceId);
                    await applyPlanSnapshot(data);
                } else {
                    const tx = await TransactionModel.findOne({ orderId: order._id });
                    if (tx?.mfPurchaseReferenceId) {
                        const { data } = await FintechPrimitivesServiceClient.get('/v2/mf_purchases/' + tx.mfPurchaseReferenceId);
                        await applyPurchaseSnapshot(data);
                    }
                }
            } catch { verificationPending = true; }
        }
        orders = await loadPaymentOrders(orderId);
    }
    const payments = await PaymentModel.find({
        $or: [
            { uniqueBundleOrderId: orderId }, { orderId: { $in: orders.map(o => o._id) } },
        ]
    }).sort({ createdAt: -1 });

    if (refresh) {
        for (let i = 0; i < payments.length; i++) {
            try { payments[i] = (await reconcilePayment(payments[i], true)) || payments[i]!; }
            catch { verificationPending = true; }
        }
    }
    // A late successful attempt must never be hidden by a newer pending/failed attempt.
    const payment = payments.find(p => collectionOutcome(p.status, p.paymentMethod) === COLLECTION_OUTCOME.RECEIVED) || payments[0];
    const collection = payment?.status === PAYMENT_STATUS.INITIATED && !payment.paymentMasterId ? COLLECTION_OUTCOME.UNRESOLVED : collectionOutcome(payment?.status, payment?.paymentMethod);
    const allReviewed = orders.every(o => [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.SUBMITTED, ORDER_STATUS.SUCCESSFUL].some(value => value === (o.status || '')));
    const consentUpdated = orders.every(o => o.isConsentUpdated);
    const sip = orders.every(o => o.orderType === ORDER_TYPE.SIP);
    const execution = sip ? planOutcome(orders.map(o => o.transactionPlanStatus || PAYMENT_ITEM_STATUS.UNKNOWN))
        : purchaseOutcome(orders.map(o => o.status || PAYMENT_ITEM_STATUS.UNKNOWN));
    const actions: PaymentAction[] = [PAYMENT_ACTION.CHECK_STATUS, PAYMENT_ACTION.RETURN_TO_ORDERS];
    if (!sip && execution !== PURCHASE_OUTCOME.COMPLETED && collection === COLLECTION_OUTCOME.NOT_STARTED && allReviewed) actions.push(consentUpdated ? PAYMENT_ACTION.PAY : PAYMENT_ACTION.CONSENT);
    if (!sip && execution !== PURCHASE_OUTCOME.FAILED && collection === COLLECTION_OUTCOME.PENDING && payment?.status === PAYMENT_STATUS.PENDING && payment.tokenUrl && !verificationPending) actions.push(PAYMENT_ACTION.RESUME);
    // Retry eligibility is deliberately based on both collection and provider purchase failure.
    if (!sip && collection === COLLECTION_OUTCOME.FAILED && !payment?.paidAt && !payment?.lateAuthorization && !payment?.refundStatus &&
        !verificationPending && payment?.lastVerifiedAt && orders.every(o => o.status === ORDER_STATUS.FAILED) &&
        orders.every(o => o.retryEligible && [FAILURE_CODES.PAYMENT_FAILURE, FAILURE_CODES.ORDER_EXPIRY].some(value => value === (o.errorCode || '')))) actions.push(PAYMENT_ACTION.RETRY);
    if (!sip && collection === COLLECTION_OUTCOME.FAILED && !payment?.paidAt && !payment?.lateAuthorization && !payment?.refundStatus &&
        !verificationPending && payment?.lastVerifiedAt && allReviewed && consentUpdated) actions.push(PAYMENT_ACTION.PAY);
    if (sip && ![PURCHASE_OUTCOME.FAILED, PURCHASE_OUTCOME.PARTIAL].some(value => value === (execution)) && orders.some(o => !o.isConsentUpdated && o.transactionPlanStatus === TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED)) actions.push(PAYMENT_ACTION.CONSENT);
    if (verificationPending || payments.some(p => [PAYMENT_STATUS.CREATING, PAYMENT_STATUS.UNKNOWN].some(value => value === (p.status || '')))) {
        for (const action of [PAYMENT_ACTION.PAY, PAYMENT_ACTION.RETRY]) { const index = actions.indexOf(action); if (index >= 0) actions.splice(index, 1); }
    }
    if (group && !group.acceptedAt) {
        for (const action of [PAYMENT_ACTION.PAY, PAYMENT_ACTION.CONSENT, PAYMENT_ACTION.RESUME, PAYMENT_ACTION.RETRY]) {
            const index = actions.indexOf(action); if (index >= 0) actions.splice(index, 1);
        }
        if (group.state === CHECKOUT_GROUP_STATE.REVIEW && group.items.some((item: any) => item.orderId)) actions.push(PAYMENT_ACTION.ACCEPT_SELECTION);
    }
    return {
        checkoutItems: group?.items.map((item: any) => ({ sourceItemId: item.sourceItemId, isin: item.isin, amount: item.amount, orderId: item.orderId && orders.some(order => String(order._id) === item.orderId && (group?.acceptedAt || (sip ? order.transactionPlanStatus === TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED : order.status === ORDER_STATUS.PENDING))) ? item.orderId : null, errors: item.errors || null })) || [],
        requiresReview: Boolean(group && !group.acceptedAt),
        orderId, investorId: String(orders[0]!.investorId), investmentType: sip ? ORDER_TYPE.SIP : orders.length > 1 ? ORDER_TYPE.PREMADE : ORDER_TYPE.LUMPSUM,
        bundleId: orders[0]!.bundleId ? String(orders[0]!.bundleId) : null,
        attemptId: payment ? String(payment._id) : null, rawPaymentStatus: payment?.status || null,
        collectionOutcome: collection, purchaseStatus: execution, verificationPending,
        lastVerifiedAt: payment?.lastVerifiedAt || null, allowedActions: actions,
        amount: orders.filter(order => !group || group.acceptedAt || (sip ? order.transactionPlanStatus === TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED : order.status === ORDER_STATUS.PENDING)).reduce((sum, order) => sum + Number(order.totalAmount), 0),
        isConsentUpdated: consentUpdated, isReviewCompleted: allReviewed,
        isPaymentPending: [COLLECTION_OUTCOME.PENDING, COLLECTION_OUTCOME.UNRESOLVED].some(value => value === (collection)),
        isPaymentFailed: collection === COLLECTION_OUTCOME.FAILED, isPaymentSuccess: collection === COLLECTION_OUTCOME.RECEIVED,
        isOrderSuccess: execution === PURCHASE_OUTCOME.COMPLETED, isOrderComplete: execution === PURCHASE_OUTCOME.COMPLETED,
        errorReason: payment?.errorReason || null,
        items: orders.map(o => ({
            orderId: String(o._id), status: o.status || PAYMENT_ITEM_STATUS.UNKNOWN,
            planStatus: o.transactionPlanStatus || null, isConsentUpdated: o.isConsentUpdated,
            amount: Number(o.totalAmount), errorCode: o.errorCode
        })),
    };
}

export async function createOrResumePayment(orderId: string, method: PaymentMethod) {
    if (![PAYMENT_METHODS.UPI, PAYMENT_METHODS.NETBANKING].some(value => value === (method))) throw new AppError('Choose UPI or netbanking', 400);
    const snapshot = await paymentSnapshot(orderId, true);
    if (snapshot.collectionOutcome !== COLLECTION_OUTCOME.NOT_STARTED && !snapshot.allowedActions.includes(PAYMENT_ACTION.PAY)) {
        const existing = snapshot.attemptId ? await PaymentModel.findById(snapshot.attemptId) : null;
        return { ...snapshot, tokenUrl: snapshot.allowedActions.includes(PAYMENT_ACTION.RESUME) ? existing?.tokenUrl : undefined };
    }
    if (!snapshot.allowedActions.includes(PAYMENT_ACTION.PAY)) throw new AppError('Order review and verified consent are required', 409);
    const orders = await loadPaymentOrders(orderId);
    const transactions = await TransactionModel.find({ orderId: { $in: orders.map(o => o._id) } });
    if (transactions.length !== orders.length || transactions.some(t => !t.mfPurchaseOldReferenceId)) {
        throw new AppError('Purchase references are still being synchronized', 409);
    }
    const { executionInvestorId } = await resolveExecutionInvestor(snapshot.investorId);
    const account = await getInvestmentAccountByInvestorProfile(executionInvestorId);
    const bank = await getBankAccountByMasterId(String(account?.folioDefaults?.payoutBankAccount || ''));
    if (!bank?.oldBankAccountMasterId || String(bank.investorProfileId) !== executionInvestorId) throw new AppError('A verified payment bank is required', 409);
    // The permanent operation record protects the gap before the payment record/provider response exists.
    const operationId = `payment:${orderId}:${snapshot.attemptId || 'initial'}`;
    try { await PaymentOperation.create({ _id: operationId }); }
    catch (error: any) {
        if (error.code === 11000) throw new AppError('Payment initiation is being verified. Check status.', 409);
        throw error;
    }
    const payment = await PaymentModel.create({
        ...(orders.length > 1 || orderId !== String(orders[0]!._id) ? { uniqueBundleOrderId: orderId } : { orderId }),
        investorId: snapshot.investorId, bankAccountId: bank._id, amount: snapshot.amount,
        operationId, paymentMethod: method, status: PAYMENT_STATUS.CREATING, returnReference: randomUUID(),
        providerOrderIds: transactions.map(t => t.mfPurchaseOldReferenceId),
    });
    await TransactionModel.updateMany({ _id: { $in: transactions.map(t => t._id) } }, { $set: { paymentId: payment._id } });
    try {
        const response = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PAYMENT, {
            amc_order_ids: payment.providerOrderIds, bank_account_id: bank.oldBankAccountMasterId,
            payment_postback_url: `${fintechPrimitives.POST_BACK_URLS.PURCHASE_SUCCESS}?attempt=${payment.returnReference}`,
            method,
        });
        await PaymentOperation.updateOne({ _id: operationId }, { $set: { providerResponse: response.data } });
        if (!response.data?.id) throw new Error('Missing provider payment identity');
        await PaymentModel.updateOne({ _id: payment._id }, {
            $set: {
                paymentMasterId: response.data.id, tokenUrl: response.data.token_url, status: PAYMENT_STATUS.PENDING,
            }
        });
        await PaymentOperation.updateOne({ _id: operationId }, { $set: { state: PAYMENT_OPERATION_STATE.COMPLETE, result: { attemptId: payment._id } } });
        return { ...await paymentSnapshot(orderId), tokenUrl: response.data.token_url };
    } catch (error) {
        await PaymentModel.updateOne({ _id: payment._id, status: PAYMENT_STATUS.CREATING }, { $set: { status: PAYMENT_STATUS.UNKNOWN } });
        await PaymentOperation.updateOne({ _id: operationId }, { $set: { state: PAYMENT_OPERATION_STATE.UNCERTAIN } });
        throw new AppError('Payment request is being verified. Check status before paying again.', 503);
    }
}
