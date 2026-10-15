import { CHECKOUT_GROUP_STATE, CHECKOUT_GROUP_KIND } from '../enums/transaction';
import type { NextFunction, Request, Response } from 'express';
import CheckoutGroup from '../models/checkout-group';
import { getOrdersByUniqueBundleOrderId } from '../models/transactionmasters/ordermaster';
import { AppError } from '../utils/error-handler';

export async function AcceptCheckoutReview(req: Request, res: Response, next: NextFunction) {
    try {
        const group = await CheckoutGroup.findById(String(req.body.orderId));
        if (!group || group.state === CHECKOUT_GROUP_STATE.UNCERTAIN || group.state === CHECKOUT_GROUP_STATE.CREATING) throw new AppError('Your selection is still being verified', 409);
        if (!group.items.some((item: any) => item.orderId)) throw new AppError('No funds are available to continue', 409);
        if (group.acceptedAt) return res.send({ status: 'success' });
        const orders = await getOrdersByUniqueBundleOrderId(String(group._id));
        const accepted = orders.filter(order => group.kind === CHECKOUT_GROUP_KIND.SIP ? order.transactionPlanStatus === 'review_completed' : order.status === 'pending');
        if (orders.some(order => group.kind === CHECKOUT_GROUP_KIND.SIP ? order.transactionPlanStatus === 'created' : order.status === 'under_review')) {
            throw new AppError('Some funds are still being reviewed. Check status shortly.', 409);
        }
        if (!accepted.length) throw new AppError('No funds are available to continue', 409);
        const selectedIds = accepted.map(order => String(order._id)).sort();
        const requestedIds = Array.isArray(req.body.orderIds) ? [...req.body.orderIds].sort() : [];
        const totalPaise = accepted.reduce((sum, order) => sum + Math.round(Number(order.totalAmount) * 100), 0);
        if (JSON.stringify(selectedIds) !== JSON.stringify(requestedIds) || Math.round(Number(req.body.amount) * 100) !== totalPaise) {
            throw new AppError('The selection changed. Check status and review it again.', 409);
        }
        // Selection is immutable; revised orders require their own checkout/consent.
        await CheckoutGroup.updateOne({ _id: group._id, acceptedAt: null }, { $set: { acceptedAt: new Date(), state: CHECKOUT_GROUP_STATE.ACCEPTED, acceptedOrderIds: accepted.map(order => String(order._id)) } });
        res.send({ status: 'success' });
    } catch (error) { next(error); }
}
