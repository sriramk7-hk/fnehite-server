import { CONSENT_STATUS, CONSENT_TYPE, ORDER_STATUS, TRANSACTION_STATUS } from "../enums/transaction";
import {
findExpiredPendingConsents, updateConsentRecordByConsentId, } from "../models/transactionmasters/consentrecord";
import { getOrderById, updateOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionByOrderId, updateTransactionById } from "../models/transactionmasters/transactionmaster";
import { logger } from "../utils/logger";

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

            // An expired OTP must not cancel an otherwise recoverable purchase or SIP.
            if (record.transactionType === CONSENT_TYPE.PURCHASE || record.transactionType === CONSENT_TYPE.SIP) continue;
            if (!record.orderId) continue;

            const order = await getOrderById(String(record.orderId));
            if (!order) continue;

            try {
                {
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
