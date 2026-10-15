import CheckoutGroup from '../models/checkout-group';
import { getOrderById } from '../models/transactionmasters/ordermaster';
import { isBatchedOrderId } from '../constants/cart';
import type { NextFunction, Request, Response } from 'express';
import { loadPaymentOrders } from '../logic/payment-orders';
import { canUserManageInvestor } from '../logic/transaction-consent';
import GoalModel from '../models/investormasters/goalmaster';
import MandateModel from '../models/transactionmasters/mandatemaster';
import PaymentModel from '../models/transactionmasters/paymentsmaster';
import DB from '../utils/db';
import { AppError } from '../utils/error-handler';

export async function PaymentAccess(req: Request, _res: Response, next: NextFunction) {
    try {
        const userId = String((req.user as any)?.userInfoId || '');
        if (!userId) throw new AppError('Unauthorized', 401);
        let orderId = String(req.params.orderId || req.body?.orderId || '');
        if (req.params.attemptId) {
            const attempt = await PaymentModel.findOne({ returnReference: String(req.params.attemptId) });
            if (!attempt) throw new AppError('Payment attempt not found', 404);
            orderId = String(attempt.uniqueBundleOrderId || attempt.orderId);
            req.params.orderId = orderId;
        }
        // Constituents share one immutable checkout and cannot bypass its review.
        if (orderId && !isBatchedOrderId(orderId) && DB.getInstance().isValidObjectId(orderId)) {
            const child = await getOrderById(orderId);
            if (child?.uniqueBundleOrderId) {
                orderId = child.uniqueBundleOrderId;
                if (req.body?.orderId) req.body.orderId = orderId;
                req.params.orderId = orderId;
            }
        }
        const mandateId = req.params.mandateId || req.body?.mandateId;
        if (mandateId) {
            if (!DB.getInstance().isValidObjectId(String(mandateId))) throw new AppError('Invalid mandate', 400);
            const mandate = await MandateModel.findById(String(mandateId));
            if (!mandate) throw new AppError('Mandate not found', 404);
            if (!await canUserManageInvestor(userId, String(mandate.investorId))) throw new AppError('You cannot manage this mandate', 403);
            if (!req.body?.investorId && !orderId) return next();
        }
        const orders = orderId ? await loadPaymentOrders(orderId) : [];
        const group = orderId && !orders.length ? await CheckoutGroup.findById(orderId) : null;
        if (orderId && !orders.length && !group) throw new AppError('Order not found', 404);
        const investors = orders.length ? orders.map(o => String(o.investorId)) :
            [String(group?.investorId || req.body?.investorId || req.params.investorId || '')];
        for (const investorId of new Set(investors)) {
            if (!DB.getInstance().isValidObjectId(investorId) || !await canUserManageInvestor(userId, investorId)) {
                throw new AppError('You cannot manage this investment', 403);
            }
        }
        if (new Set(investors).size !== 1) throw new AppError('Invalid investment group', 409);
        if (req.body?.goalId) {
            if (!DB.getInstance().isValidObjectId(req.body.goalId)) throw new AppError('Invalid goal', 400);
            const goal = await GoalModel.findById(req.body.goalId);
            if (!goal || String(goal.investorId) !== investors[0]) throw new AppError('Goal does not belong to this investor', 403);
        }
        // Readiness checks must use the validated investor, not a mutable client header.
        req.headers.investorprofileid = investors[0]!;
        next();
    } catch (error) { next(error); }
}
