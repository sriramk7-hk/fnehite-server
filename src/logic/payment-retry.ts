import { PAYMENT_OPERATION_STATE, ORDER_STATUS, FAILURE_CODES, PURCHASE_GATEWAY } from '../enums/transaction';
import PaymentOperation from '../models/payment-operation';
import TransactionModel from '../models/transactionmasters/transactionmaster';
import { FintechPrimitivesServiceClient } from '../utils/axios';
import { retryMFPurchase } from '../utils/purchases/mfpurchases';
import { loadPaymentOrders } from './payment-orders';
import { applyPurchaseSnapshot } from './purchase-effects';

/** Resume a recorded retry across partial batch responses. This never creates a payment. */
export async function resumePurchaseRetry(operationId: string) {
    const operation = await PaymentOperation.findOneAndUpdate({
        _id: operationId, state: { $ne: PAYMENT_OPERATION_STATE.COMPLETE },
        leaseUntil: { $not: { $gt: new Date() } },
    }, { $set: { leaseUntil: new Date(Date.now() + 120000) } }, { new: true });
    if (!operation) return;
    try {
        const orders = await loadPaymentOrders(operation.requestBody.orderId);
        const transactions = await TransactionModel.find({ orderId: { $in: orders.map(order => order._id) } });
        for (const tx of transactions) {
            let { data: remote } = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases/${tx.mfPurchaseReferenceId}`);
            if (remote.state === ORDER_STATUS.FAILED) {
                if (remote.gateway !== PURCHASE_GATEWAY.RTA || ![FAILURE_CODES.PAYMENT_FAILURE, FAILURE_CODES.ORDER_EXPIRY].some(value => value === (remote.failure_code))) {
                    throw new Error('Provider purchase is not eligible for retry');
                }
                // The provider enforces its market-day expiry window; do not invent a local calendar.
                remote = await retryMFPurchase(String(tx.mfPurchaseReferenceId));
            }
            await applyPurchaseSnapshot(remote);
        }
        await PaymentOperation.updateOne({ _id: operationId }, { $set: { state: PAYMENT_OPERATION_STATE.COMPLETE } });
    } catch (error) {
        await PaymentOperation.updateOne({ _id: operationId }, { $set: { state: PAYMENT_OPERATION_STATE.UNCERTAIN } });
        throw error;
    } finally {
        await PaymentOperation.updateOne({ _id: operationId }, { $unset: { leaseUntil: 1 } });
    }
}
