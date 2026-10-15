import { CHECKOUT_GROUP_KIND, ORDER_TYPE, ORDER_STATUS, TRANSACTION_TYPE, TRANSACTION_STATUS, FAILURE_CODES, PURCHASE_GATEWAY } from '../enums/transaction';
import GoalModel from '../models/investormasters/goalmaster';
import HoldingsModel from '../models/investormasters/holdingsmaster';
import { getFundByISIN } from '../models/mutualfundsmaster';
import OrderModel from '../models/transactionmasters/ordermaster';
import TransactionModel from '../models/transactionmasters/transactionmaster';
import { AppError } from '../utils/error-handler';
import { recoverProviderOrder } from './provider-recovery';

/** Each financial effect has a marker on the document it changes, in the same atomic write. */
export async function applyPurchaseSnapshot(remote: any) {
    let tx = await TransactionModel.findOne({ mfPurchaseReferenceId: remote.id });
    if (!tx && remote.source_ref_id) { await recoverProviderOrder(remote, CHECKOUT_GROUP_KIND.LUMPSUM); tx = await TransactionModel.findOne({ mfPurchaseReferenceId: remote.id }); }
    if (!tx && remote.plan) {
        const parent = await OrderModel.findOne({ mfPurchasePlanReferenceId: remote.plan });
        const fund = await getFundByISIN(remote.scheme);
        if (!parent || !fund) throw new Error('Installment parent or fund has not synchronized yet');
        const order = await OrderModel.findOneAndUpdate({ providerPurchaseId: remote.id }, {
            $setOnInsert: {
                providerPurchaseId: remote.id, investorId: parent.investorId, executedByInvestorId: parent.executedByInvestorId,
                orderType: ORDER_TYPE.LUMPSUM, totalAmount: remote.amount, isSIPPlanOrder: true, sipPlanOrderId: parent._id,
                items: [{ fundId: fund._id, amount: remote.amount }], goalId: parent.goalId, isLinkedToGoal: parent.isLinkedToGoal,
            }
        }, { upsert: true, new: true });
        tx = await TransactionModel.findOneAndUpdate({ mfPurchaseReferenceId: remote.id }, {
            $setOnInsert: {
                orderId: order._id, investorId: parent.investorId, executedByInvestorId: parent.executedByInvestorId,
                effectsManaged: true, fundId: fund._id, amount: remote.amount, transactionType: TRANSACTION_TYPE.BUY, mfPurchaseReferenceId: remote.id,
                mfPurchaseOldReferenceId: remote.old_id, status: TRANSACTION_STATUS.PENDING,
            }
        }, { upsert: true, new: true });
    }
    if (!tx) throw new Error('Purchase has not synchronized yet');
    // Historical amounts must be reconciled before introducing replay-safe markers.
    if (!tx.effectsManaged) throw new Error('Historical purchase requires the payment lifecycle migration');
    const claimed = await TransactionModel.findOneAndUpdate({ _id: tx._id, snapshotLeaseUntil: { $not: { $gt: new Date() } } },
        { $set: { snapshotLeaseUntil: new Date(Date.now() + 60000) } }, { new: true });
    if (!claimed) throw new Error('Purchase synchronization already in progress');
    try {
        const order = await OrderModel.findById(tx.orderId);
        if (!order) throw new Error('Purchase order is missing');
        const state = String(remote.state || '');
        if (![ORDER_STATUS.UNDER_REVIEW, ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.SUBMITTED, ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.FAILED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REVERSED].some(value => value === (state))) {
            throw new AppError('Unknown provider purchase state', 502);
        }
        // Do not regress settled purchases on an overlapping older fetch.
        if (order.status === ORDER_STATUS.REVERSED && state !== ORDER_STATUS.REVERSED) return;
        if (order.status === ORDER_STATUS.SUCCESSFUL && ![ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.REVERSED].some(value => value === (state))) return;
        const successful = state === ORDER_STATUS.SUCCESSFUL;
        const status = successful ? TRANSACTION_STATUS.SUCCESS : [ORDER_STATUS.FAILED, ORDER_STATUS.REVERSED].some(value => value === (state)) ? TRANSACTION_STATUS.FAILED : state === ORDER_STATUS.CANCELLED ? TRANSACTION_STATUS.CANCELLED : TRANSACTION_STATUS.PENDING;
        await TransactionModel.updateOne({ _id: tx._id }, {
            $set: {
                status, folioNumber: remote.folio_number, units: remote.allotted_units ?? tx.units,
                nav: remote.purchased_price ?? tx.nav, mfPurchaseOldReferenceId: remote.old_id ?? tx.mfPurchaseOldReferenceId,
            }
        });
        await OrderModel.updateOne({ _id: order._id }, {
            $set: {
                status: state,
                retryEligible: remote.gateway !== PURCHASE_GATEWAY.ONDC && remote.gateway != null && !remote.plan &&
                    [FAILURE_CODES.ORDER_EXPIRY, FAILURE_CODES.PAYMENT_FAILURE].some(value => value === (remote.failure_code)),
                errorCode: remote.failure_code || null, ...(remote.consent?.email ? { isConsentUpdated: true } : {}),
            }
        });
        const key = `purchase:${remote.id}`;
        const amount = Number(tx.amount);
        const units = Number(remote.allotted_units || 0);
        let goalId = order.isLinkedToGoal ? order.goalId : null;
        if (!goalId && order.sipPlanOrderId) {
            const parent = await OrderModel.findById(order.sipPlanOrderId);
            goalId = parent?.isLinkedToGoal ? parent.goalId : null;
        }
        if (successful) {
            try {
                await HoldingsModel.updateOne({ investorId: tx.investorId, fundId: tx.fundId },
                    { $setOnInsert: { investorId: tx.investorId, fundId: tx.fundId } }, { upsert: true });
            } catch (error: any) { if (error.code !== 11000) throw error; }
            await HoldingsModel.updateOne({ investorId: tx.investorId, fundId: tx.fundId, appliedPurchaseEffects: { $ne: key } }, {
                $inc: { investedAmount: amount, totalUnits: units }, $addToSet: { appliedPurchaseEffects: key },
                $push: { folios: { folioNumber: remote.folio_number, amount, purchaseEffect: key } },
            });
            if (goalId) await GoalModel.updateOne({ _id: goalId, appliedPurchaseEffects: { $nin: [key, `${key}:detached`] } }, {
                $inc: { currentAmount: amount }, $addToSet: { appliedPurchaseEffects: key },
            });
        } else if (state === ORDER_STATUS.REVERSED) {
            const reversal = `${key}:reversed`;
            await HoldingsModel.updateOne({
                investorId: tx.investorId, fundId: tx.fundId,
                appliedPurchaseEffects: { $all: [key], $nin: [reversal] }
            }, {
                $inc: { investedAmount: -amount, totalUnits: -Number(tx.units || 0) },
                $addToSet: { appliedPurchaseEffects: reversal },
                $pull: { folios: { purchaseEffect: key } },
            });
            if (goalId) await GoalModel.updateOne({ _id: goalId, appliedPurchaseEffects: { $all: [key], $nin: [reversal] } }, {
                $inc: { currentAmount: -amount }, $addToSet: { appliedPurchaseEffects: reversal },
            });
        }
    } finally {
        await TransactionModel.updateOne({ _id: tx._id }, { $unset: { snapshotLeaseUntil: 1 } });
    }
}
