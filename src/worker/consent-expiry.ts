import { logger } from "../utils/logger";
import {
    findExpiredPendingConsents,
    updateConsentRecordByConsentId,
} from "../models/transactionmasters/consentrecord";
import { getOrderById, updateOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionByOrderId, updateTransactionById } from "../models/transactionmasters/transactionmaster";
import { cancelPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { CONSENT_STATUS, CONSENT_TYPE, ORDER_STATUS, ORDER_TYPE, SIP_CANCELLATION_CODE, TRANSACTION_PLAN_STATUS, TRANSACTION_STATUS } from "../enums/transaction";

/**
 * Marks PENDING consents past their 10-min expiry window as EXPIRED and rolls
 * back any order attached to them so users can't act on a stale consent.
 */
export async function expirePendingConsents() {
    try {
        const expired = await findExpiredPendingConsents();
        if (expired.length === 0) return;

        logger.info(`Expiring ${expired.length} pending consent record(s)`);

        for (const record of expired) {
            await updateConsentRecordByConsentId(record.consentId, {
                status: CONSENT_STATUS.EXPIRED,
                failureReason: "code_expired",
            });

            if (!record.orderId) continue;

            const order = await getOrderById(String(record.orderId));
            if (!order) continue;

            try {
                if (record.transactionType === CONSENT_TYPE.SIP && order.orderType === ORDER_TYPE.SIP) {
                    await updateOrderById(String(order._id), {
                        transactionPlanStatus: TRANSACTION_PLAN_STATUS.CANCELLED,
                        'sipDetails.isActive': false,
                        errorCode: 'consent_expired',
                    });
                    if (order.mfPurchasePlanReferenceId) {
                        try {
                            await cancelPurchasePlanSIP({
                                id: order.mfPurchasePlanReferenceId,
                                cancellation_code: SIP_CANCELLATION_CODE.CUSTOM_REASON,
                                cancellation_reason: 'consent_expired',
                            });
                        } catch (e: any) {
                            logger.error('Failed to cancel FP SIP after consent expiry', e);
                        }
                    }
                } else {
                    // Purchase or Redemption
                    await updateOrderById(String(order._id), {
                        status: ORDER_STATUS.FAILED,
                        errorCode: 'consent_expired',
                    });
                    const tx = await getTransactionByOrderId(String(order._id));
                    if (tx) {
                        await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
                    }
                }
            } catch (rollbackErr: any) {
                logger.error(`Failed to rollback order for expired consent ${record.consentId}`, rollbackErr);
            }
        }
    } catch (err: any) {
        logger.error("Error during consent expiry job:", err);
    }
}
