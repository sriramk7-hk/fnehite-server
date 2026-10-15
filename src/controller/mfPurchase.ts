import { CHECKOUT_GROUP_KIND, CONSENT_TYPE, ORDER_STATUS, PAYMENT_ACTION, PAYMENT_METHODS } from '../enums/transaction';
import express from "express";
import HttpStatus from "http-status";
import constants from "../constants";
import { isBatchedOrderId } from "../constants/cart";
import fintechPrimitives from "../constants/fintech-primitives";

import { resolveExecutionInvestor } from "../logic/execution-investor";
import { FinalizeLocalOrderRecords, InitiateMFLumpsumPurchase, ProcessBatchLumpsumOrder } from "../logic/mutualfunds";
import { createOrResumePayment, paymentSnapshot } from '../logic/payment-lifecycle';
import { loadPaymentOrders } from '../logic/payment-orders';
import { resumePurchaseRetry } from '../logic/payment-retry';
import { allocatePaise } from '../logic/payment-state';
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";
import { assertConsentValid } from "../logic/transaction-consent";
import CheckoutGroup from '../models/checkout-group';
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getFundByBundleId } from "../models/mutualfundsmaster";
import PaymentOperation from '../models/payment-operation';
import { attachGoalToBundleOrders, getOrderById, updateOrderById, updateOrdersByIds } from "../models/transactionmasters/ordermaster";
import { getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { AppError } from "../utils/error-handler";
import { logger } from "../utils/logger";
import { generateUniqueBundleOrderId, updateMFOrder } from "../utils/purchases/mfpurchases";

const CreateLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, goalId } = req.body;
        const ip_address = req.headers.client_ip as string;

        if (!investorId || !isin || !amount) {
            next(new AppError("Missing required fields: investorId, isin, amount", HttpStatus.BAD_REQUEST));
            return;
        }

        let lumpsumOrder = await InitiateMFLumpsumPurchase({ investorId, isin, amount, ipAddress: ip_address || "" })

        let localOrder = {} as any
        if (lumpsumOrder) {
            await PaymentOperation.updateOne({ _id: res.locals.paymentOperationId }, { $set: { providerResponse: {
                kind: CHECKOUT_GROUP_KIND.LUMPSUM, remote: lumpsumOrder.apiResponse, metadata: { fundInternalId: lumpsumOrder.fundId,
                    investorInternalId: lumpsumOrder.recordedInvestorId, executedByInvestorId: lumpsumOrder.executionInvestorId, goalId },
            } } });
            localOrder = await FinalizeLocalOrderRecords(lumpsumOrder.apiResponse, {
                fundInternalId: lumpsumOrder.fundId,
                investorInternalId: lumpsumOrder.recordedInvestorId,
                executedByInvestorId: lumpsumOrder.executionInvestorId,
                goalId
            })
            scheduleReconcileRecordOnly(lumpsumOrder.recordedInvestorId);
        }
        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: localOrder?.orderId, transactionId: localOrder?.transactionId });

    } catch (error: any) {
        if (error instanceof AppError) return next(error);
        logger.error('CreateLumpsumPurchase error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CreateBatchLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { investorId, bundleId, totalAmount, goalId } = req.body
    const ip_address = req.headers.client_ip as string;

    try {

        let bundle = await getFundByBundleId(bundleId)
        let uniqueBundleOrderId = generateUniqueBundleOrderId()

        if (bundle?.bundleConstituents && bundle.bundleConstituents.length) {

            let orders = [] as any;

            let investmentAmount = Number(totalAmount)
            const allocations = allocatePaise(investmentAmount, bundle.bundleConstituents.map((item: any) => item.percentage))

            bundle.bundleConstituents.map((val: any, index: number) => {
                orders.push({
                    isin: val?.fundId?.isin,
                    amount: allocations[index]
                })
            })

            const result = await ProcessBatchLumpsumOrder(orders, { ip_address, investorId, bundleId: bundle._id, uniqueBundleOrderId, goalId })

            if (goalId) {
                await attachGoalToBundleOrders(uniqueBundleOrderId, goalId);
            }

            scheduleReconcileRecordOnly(investorId);

            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, ...result, bundleId: bundle._id });
        }

        next(new AppError('Bundle Not Found', HttpStatus.BAD_REQUEST));
    } catch (err: any) {
        if (err instanceof AppError) return next(err);
        logger.error('CreateBatchLumpsumPurchase error', err);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const GetOrderReviewStatus = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.params as any;

        if (!orderId) {
            next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));
            return;
        }

        if (isBatchedOrderId(String(orderId))) {
            const group = await CheckoutGroup.findById(String(orderId));
            if (!group?.acceptedAt) throw new AppError('Review this selection before consent', 409);
            const orders = await loadPaymentOrders(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            let isReviewCompleted = orders.every(order => order.status === ORDER_STATUS.PENDING);
            let totalAmount = orders.reduce((sum, order) => sum + parseFloat(String(order.totalAmount)), 0);
            let isConsentUpdated = orders.every(order => order.isConsentUpdated)

            let orderDetails = {
                amount: totalAmount,
            }
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId, isReviewCompleted: isReviewCompleted, orderDetails, isConsentUpdated });
        }

        const order = await getOrderById(String(orderId));
        if (!order) {
            next(new AppError('Order not found', HttpStatus.NOT_FOUND));
            return;
        }

        let isReviewCompleted = order.status === ORDER_STATUS.PENDING;
        let isConsentUpdated = order.isConsentUpdated ? true : false

        let orderDetails = {
            amount: parseFloat(String(order.totalAmount)),
        }
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId, isReviewCompleted: isReviewCompleted, orderDetails, isConsentUpdated });

    } catch (error: any) {
        if (error instanceof AppError) return next(error);
        logger.error('GetOrderReviewStatus error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const OrderConsentUpdation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, consentId } = req.body;

        if (!orderId) {
            next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));
            return;
        }

        if (isBatchedOrderId(String(orderId))) {
            const orders = await loadPaymentOrders(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            let isConsentUpdated = orders.every(order => order.isConsentUpdated);
            if (isConsentUpdated) {
                return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
            }

            try {
                await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.PURCHASE, uniqueBundleOrderId: String(orderId), investorId: String(orders[0]!.investorId) });
            } catch (consentErr: any) {
                return next(consentErr);
            }

            // Group by investorId (all orders in a bundle have the same investor).
            // For record-only minors, contacts live on the guardian who actually executes the order.
            // Trust resolveExecutionInvestor — self-heals orders with a stale/wrong executedByInvestorId.
            const { executionInvestorId: batchExecId } = await resolveExecutionInvestor(String(orders[0]?.investorId));
            const contactInvestorId = String(batchExecId);
            let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(contactInvestorId);
            let emailMaster = await getOneEmailMasterByInvestorId(contactInvestorId);

            const ordersToUpdate = orders.filter((o: any) => !o.isConsentUpdated);

            if (ordersToUpdate.length > 0) {
                const orderIdsToUpdate = ordersToUpdate.map((o: any) => String(o._id));
                const transactions = await getTransactionsByOrderIds(orderIdsToUpdate);
                let batchConsentUpdation = []

                for (const tx of transactions) {
                    if (tx.mfPurchaseReferenceId) {
                        // batchConsentUpdation.push({
                        //     id: tx.mfPurchaseReferenceId,
                        //     consent: {
                        //         email: emailMaster?.email,
                        //         isd_code: fintechPrimitives.INDIAN_ISD_CODE,
                        //         mobile: phoneNumberMaster?.phoneNumber
                        //     }
                        // });

                        await updateMFOrder({
                            id: tx?.mfPurchaseReferenceId,
                            consent: {
                                email: emailMaster?.email,
                                isd_code: fintechPrimitives.INDIAN_ISD_CODE,
                                mobile: phoneNumberMaster?.phoneNumber
                            }
                        });
                    }
                }

                await updateOrdersByIds(orderIdsToUpdate, { isConsentUpdated: true });
                return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });

                // try {
                //     let respData = await updateBatchMFOrder({ mf_purchases: batchConsentUpdation })
                //     if (respData?.data) {
                //         await updateOrdersByIds(orderIdsToUpdate, { isConsentUpdated: true });
                //         return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
                //     }
                // } catch (e: any) {
                //     logger.error(`Error updating consent for batch mf_purchases`, e);
                // }
            }

            return next(new AppError('Failed to update consent', HttpStatus.INTERNAL_SERVER_ERROR));
        }

        const order = await getOrderById(String(orderId));
        if (!order) {
            next(new AppError('Order not found', HttpStatus.NOT_FOUND));
            return;
        }
        const transaction = await getTransactionByOrderId(String(orderId));

        if (order.isConsentUpdated) {
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
        }

        try {
            await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.PURCHASE, investorId: String(order.investorId), orderId: String(orderId) });
        } catch (consentErr: any) {
            return next(consentErr);
        }

        const { executionInvestorId: singleExecId } = await resolveExecutionInvestor(String(order.investorId));
        const contactInvestorIdSingle = String(singleExecId);
        let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(contactInvestorIdSingle);
        let emailMaster = await getOneEmailMasterByInvestorId(contactInvestorIdSingle);

        let respData = await updateMFOrder({
            id: transaction?.mfPurchaseReferenceId,
            consent: {
                email: emailMaster?.email,
                isd_code: fintechPrimitives.INDIAN_ISD_CODE,
                mobile: phoneNumberMaster?.phoneNumber
            }
        });

        if (respData?.id) {
            await updateOrderById(String(orderId), { isConsentUpdated: true });
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
        }

        next(new AppError('Failed to update consent', HttpStatus.INTERNAL_SERVER_ERROR));

    } catch (error: any) {
        if (error instanceof AppError) return next(error);
        logger.error('OrderConsentUpdation error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CreatePayment = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const requestedMethod: unknown = req.body.paymentMethod || PAYMENT_METHODS.UPI;
        const method = Object.values(PAYMENT_METHODS).find(value => value === requestedMethod);
        if (!method) throw new AppError('Choose UPI or netbanking', HttpStatus.BAD_REQUEST);
        const result = await createOrResumePayment(String(req.body.orderId), method);
        return res.status(200).send({ status: constants.SUCCESS, ...result });
    } catch (error) { next(error); }
};

const GetOrderStatus = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const result = await paymentSnapshot(String(req.params.orderId || req.body.orderId), req.method === 'POST');
        return res.status(200).send({ status: constants.SUCCESS, ...result });
    } catch (error) { next(error); }
};

// Compatibility endpoint: collection never writes a successful purchase/allotment.
const CompleteLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const result = await paymentSnapshot(String(req.body.orderId), true);
        return res.status(200).send({ status: constants.SUCCESS, ...result });
    } catch (error) { next(error); }
};
const RetryLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const orderId = String(req.body.orderId);
        const snapshot = await paymentSnapshot(orderId, true);
        if (!snapshot.allowedActions.includes(PAYMENT_ACTION.RETRY)) throw new AppError('This payment is not eligible for retry. Check its status.', 409);
        const operationId = 'retry:' + orderId + ':' + snapshot.attemptId;
        try { await PaymentOperation.create({ _id: operationId, route: 'internal:purchase-retry', requestBody: { orderId } }); }
        catch (error: any) {
        if (error instanceof AppError) return next(error);
            if (error.code === 11000) throw new AppError('Retry is already being verified. Check status.', 409);
            throw error;
        }
        await resumePurchaseRetry(operationId);
        res.send({ status: constants.SUCCESS, orderId });
    } catch (error) { next(error); }
};

export { CompleteLumpsumOrder,CreateBatchLumpsumOrder,CreateLumpsumPurchase,CreatePayment,GetOrderReviewStatus,GetOrderStatus,OrderConsentUpdation,RetryLumpsumPurchase };
