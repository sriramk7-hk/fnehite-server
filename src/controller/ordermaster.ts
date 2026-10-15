import express from "express";
import HttpStatus from 'http-status';
import constants from "../constants";
import { TransformLinkableOrders, TransformPendingOrders } from "../logic/orders";
import { paymentSnapshot } from '../logic/payment-lifecycle';
import { getPendingOrdersForInvestors, getUnlinkedSuccessfulActiveOrdersSIPForInvestor, getUnlinkedSuccessfulOrdersLumpsumForInvestor } from "../models/transactionmasters/ordermaster";
import { getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";

const GetPendingOrdersInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorId as string

    let pendingOrders = await getPendingOrdersForInvestors(investorId)

    let transactionsBasedOnOrders = await getTransactionsByOrderIds(pendingOrders.map((order: any) => String(order._id)));

    let transformedOrders = TransformPendingOrders(pendingOrders, transactionsBasedOnOrders)

    for (const order of transformedOrders) {
        const snapshot = await paymentSnapshot(String(order.orderId));
        Object.assign(order, { id: String(order.orderId), isPaymentCompleted: snapshot.isPaymentSuccess,
            isPaymentPending: snapshot.isPaymentPending, isPaymentFailed: snapshot.isPaymentFailed,
            statusText: snapshot.collectionOutcome === 'received' ? 'Payment received; investment processing' : order.statusText,
            allowedActions: snapshot.allowedActions });
    }
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, orders: transformedOrders })
}

const GetLinkableOrdersForInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorId as string

    // Fetch orders that are successful but not yet linked to any goal
    let linkableOrders = await getUnlinkedSuccessfulOrdersLumpsumForInvestor(investorId)
    let linkableSIPOrders = await getUnlinkedSuccessfulActiveOrdersSIPForInvestor(investorId)
    let transformedOrders = TransformLinkableOrders([...linkableOrders, ...linkableSIPOrders])

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, orders: transformedOrders })
}

export { GetLinkableOrdersForInvestor,GetPendingOrdersInvestor };
