import OrderModel from '../models/transactionmasters/ordermaster';
import { logger } from '../utils/logger';
import { synchronizeSIP } from './payment-reconcile';

let running = false;
export async function generateSIPInstallments() {
    if (running) return;
    running = true;
    try {
        const orders = await OrderModel.find({ orderType: 'SIP', mfPurchasePlanReferenceId: { $ne: null } });
        for (const order of orders) {
            try { await synchronizeSIP(order.mfPurchasePlanReferenceId!); }
            catch { logger.warn('SIP synchronization will retry', { orderId: String(order._id) }); }
        }
    } finally { running = false; }
}
