import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getPendingOrdersForInvestors, getUnlinkedSuccessfulOrdersLumpsumForInvestor, getUnlinkedSuccessfulActiveOrdersSIPForInvestor } from "../models/transactionmasters/ordermaster"
import { TransformPendingOrders, TransformLinkableOrders } from "../logic/orders";
import { getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";

const GetPendingOrdersInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorId as string

    let pendingOrders = await getPendingOrdersForInvestors(investorId)

    let transactionsBasedOnOrders = await getTransactionsByOrderIds(pendingOrders.map((order: any) => String(order._id)));

    let transformedOrders = TransformPendingOrders(pendingOrders, transactionsBasedOnOrders)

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

export { GetPendingOrdersInvestor, GetLinkableOrdersForInvestor }