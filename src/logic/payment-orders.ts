import { isBatchedOrderId } from '../constants/cart';
import CheckoutGroup from '../models/checkout-group';
import { getOrderById, getOrdersByUniqueBundleOrderId } from '../models/transactionmasters/ordermaster';
import DB from '../utils/db';
import { AppError } from '../utils/error-handler';

export async function loadPaymentOrders(orderId: string) {
    if (isBatchedOrderId(orderId)) {
        const orders = await getOrdersByUniqueBundleOrderId(orderId);
        const group = await CheckoutGroup.findById(orderId);
        return group?.acceptedAt && group.acceptedOrderIds.length
            ? orders.filter(order => group.acceptedOrderIds.includes(String(order._id))) : orders;
    }
    if (!DB.getInstance().isValidObjectId(orderId)) throw new AppError('Invalid order reference', 400);
    const order = await getOrderById(orderId);
    return order ? [order] : [];
}
