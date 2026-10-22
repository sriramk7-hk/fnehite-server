import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFOrder, generateUniqueBundleOrderId, getMFOrder, updateMFOrder, updateBatchMFOrder, retryMFPurchase } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getOrderById, getOrdersByUniqueBundleOrderId, updateOrdersByIds, attachGoalToBundleOrders } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionById, getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN, getFundByBundleId } from "../models/mutualfundsmaster";
import { BUNDLE_ORDER_ID_PREFIX } from "../constants/funds";
import { isBatchedOrderId } from "../constants/cart";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, PAYMENT_STATUS, CONSENT_TYPE } from "../enums/transaction";
import { assertConsentValid } from "../logic/transaction-consent";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createPayment, updatePayment, getPaymentById, getLastestPaymentByOrderId, getLastestPaymentByUniqueBundleOrderId } from "../models/transactionmasters/paymentsmaster";
import { TRANSACTION_PLAN_STATUS } from "../enums/transaction";
import { TransformSIPOrders } from "../logic/orders";
import { createPaymentMaster } from "../utils/transactions/payment";
import fintechPrimitives from "../constants/fintech-primitives";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { getBankAccountByMasterId } from "../models/investormasters/bankaccountmaster";
import { addMinutesWithOptions } from "date-fns/fp";
import { InitiateMFLumpsumPurchase, FinalizeLocalOrderRecords, ProcessBatchLumpsumOrder } from "../logic/mutualfunds";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";
import { resolveExecutionInvestor } from "../logic/execution-investor";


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
        logger.error('CreateLumpsumPurchase error', error);
        if (error instanceof AppError) return next(error);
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

            if (typeof totalAmount !== 'number' || !Number.isFinite(totalAmount) || totalAmount <= 0) {
                return next(new AppError('Enter a valid investment amount greater than zero', HttpStatus.BAD_REQUEST));
            }
            let investmentAmount = totalAmount

            bundle.bundleConstituents.map((val: any) => {
                orders.push({
                    isin: val?.fundId?.isin,
                    amount: investmentAmount * (val.percentage / 100)
                })
            })

            await ProcessBatchLumpsumOrder(orders, { ip_address, investorId, bundleId: bundle._id, uniqueBundleOrderId })

            if (goalId) {
                await attachGoalToBundleOrders(uniqueBundleOrderId, goalId);
            }

            scheduleReconcileRecordOnly(investorId);

            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, uniqueBundleOrderId, bundleId: bundle._id });
        }

        next(new AppError('Bundle Not Found', HttpStatus.BAD_REQUEST));
    } catch (err: any) {
        logger.error('CreateBatchLumpsumPurchase error', err);
        if (err instanceof AppError) return next(err);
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
            const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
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
            const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            let isConsentUpdated = orders.every(order => order.isConsentUpdated);
            if (isConsentUpdated) {
                return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
            }

            try {
                await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.PURCHASE });
            } catch (consentErr: any) {
                const orderIds = orders.map((o: any) => String(o._id));
                await updateOrdersByIds(orderIds, { status: ORDER_STATUS.FAILED, errorCode: 'consent_not_verified' });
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
            await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.PURCHASE, orderId: String(orderId) });
        } catch (consentErr: any) {
            await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED, errorCode: 'consent_not_verified' });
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
        logger.error('OrderConsentUpdation error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CreatePayment = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, transactionId, paymentMethod } = req.body;

        if (!orderId) {
            next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));
            return;
        }

        if (isBatchedOrderId(String(orderId))) {
            let orders = await getOrdersByUniqueBundleOrderId(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            let paymentObj = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
            if (paymentObj) {
                if (paymentObj.status === PAYMENT_STATUS.SUCCESS) {
                    next(new AppError('Payment already completed for this order', HttpStatus.BAD_REQUEST));
                    return;
                } else if (paymentObj.status !== PAYMENT_STATUS.FAILED && paymentObj.tokenUrl) {
                    return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, tokenUrl: paymentObj.tokenUrl });
                }
            }

            let totalAmount = orders.reduce((sum, order) => sum + parseFloat(String(order.totalAmount)), 0);

            const recordedInvestorId = String(orders[0]?.investorId);
            const { executionInvestorId: batchPayExecId } = await resolveExecutionInvestor(String(orders[0]?.investorId));
            const executingInvestorId = String(batchPayExecId);
            let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(executingInvestorId);
            let bankAccount = await getBankAccountByMasterId(String(mfInvestmentAccount?.folioDefaults?.payoutBankAccount || ''));

            let payment = await createPayment({
                uniqueBundleOrderId: orderId,
                investorId: recordedInvestorId,
                bankAccountId: bankAccount?._id,
                paymentMethod: paymentMethod,
                amount: totalAmount,
                status: PAYMENT_STATUS.INITIATED,
                paidAt: new Date()
            });

            let orderIds = orders.map((o: any) => String(o._id));
            let transactions = await getTransactionsByOrderIds(orderIds);

            for (let tx of transactions) {
                await updateTransactionById(String(tx._id), { paymentId: payment._id });
            }

            let amc_order_ids = transactions.map((tx: any) => tx.mfPurchaseOldReferenceId).filter(id => id != null);

            let respData = await createPaymentMaster({
                amc_order_ids: amc_order_ids,
                bank_account_id: bankAccount?.oldBankAccountMasterId,
                payment_postback_url: fintechPrimitives.POST_BACK_URLS.PURCHASE_SUCCESS,
                method: paymentMethod
            })

            if (respData && respData?.token_url) {
                await updatePayment(String(payment._id), { paymentMasterId: respData.id, tokenUrl: respData.token_url, status: PAYMENT_STATUS.PENDING });
                let batchConsentUpdation = transactions.map((tx: any) => ({
                    id: tx.mfPurchaseReferenceId,
                    state: ORDER_STATUS.CONFIRMED
                }));
                try {
                    await updateBatchMFOrder({ mf_purchases: batchConsentUpdation });
                } catch (e: any) {
                    logger.error(`Error updating batch mf_purchases for payment confirmed state`, e);
                }
                return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, tokenUrl: respData.token_url });
            }

            next(new AppError('Payment initiation failed', HttpStatus.OK));
            return;
        }

        let order = await getOrderById(String(orderId));
        if (!order) {
            next(new AppError('Order not found', HttpStatus.NOT_FOUND));
            return;
        }

        let paymentObj = await getLastestPaymentByOrderId(String(orderId));
        if (paymentObj) {
            if (paymentObj.status === PAYMENT_STATUS.SUCCESS) {
                next(new AppError('Payment already completed for this order', HttpStatus.BAD_REQUEST));
                return;
            } else if (paymentObj.status !== PAYMENT_STATUS.FAILED && paymentObj.tokenUrl) {
                return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, tokenUrl: paymentObj.tokenUrl });
            }
        }

        let transaction = await getTransactionById(String(transactionId));

        const { executionInvestorId: singlePayExecId } = await resolveExecutionInvestor(String(order.investorId));
        const executingInvestorIdSingle = String(singlePayExecId);
        let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(executingInvestorIdSingle);

        let bankAccount = await getBankAccountByMasterId(String(mfInvestmentAccount?.folioDefaults?.payoutBankAccount || ''));

        let payment = await createPayment({
            orderId: orderId,
            investorId: order.investorId,
            bankAccountId: bankAccount?._id,
            paymentMethod: paymentMethod,
            amount: order.totalAmount,
            status: PAYMENT_STATUS.INITIATED,
            paidAt: new Date()
        });

        await updateTransactionById(String(transactionId), { paymentId: payment._id });

        let respData = await createPaymentMaster({
            amc_order_ids: [transaction?.mfPurchaseOldReferenceId],
            bank_account_id: bankAccount?.oldBankAccountMasterId,
            payment_postback_url: fintechPrimitives.POST_BACK_URLS.PURCHASE_SUCCESS,
            method: paymentMethod
        })

        if (respData && respData?.token_url) {
            await updatePayment(String(payment._id), { paymentMasterId: respData.id, tokenUrl: respData.token_url, status: PAYMENT_STATUS.PENDING });
            await updateMFOrder({
                id: transaction?.mfPurchaseReferenceId,
                state: ORDER_STATUS.CONFIRMED
            });
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, tokenUrl: respData.token_url });
        }

        next(new AppError('Payment initiation failed', HttpStatus.OK));

    } catch (error: any) {
        logger.error('CreatePayment error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const GetOrderStatus = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { orderId } = req.params as any

        if (isBatchedOrderId(String(orderId))) {
            const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            const paymentData = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
            if (!paymentData) {
                next(new AppError('Payment not found', HttpStatus.NOT_FOUND));
                return;
            }

            const isOrderSuccess = orders.every((order: any) => order.status === ORDER_STATUS.SUCCESSFUL);
            const isPaymentPending = paymentData.status === PAYMENT_STATUS.PENDING;
            const isPaymentFailed = paymentData.status === PAYMENT_STATUS.FAILED;
            const isPaymentSuccess = paymentData.status === PAYMENT_STATUS.SUCCESS;

            return res.status(HttpStatus.OK).send({
                status: constants.SUCCESS,
                isPaymentPending,
                isPaymentFailed,
                isPaymentSuccess,
                isOrderSuccess
            });
        }

        let order = await getOrderById(orderId)
        let transaction = await getTransactionByOrderId(orderId)
        if (!transaction) {
            next(new AppError('Order does not exist', HttpStatus.BAD_REQUEST));
            return;
        }

        let paymentObj: any = transaction?.paymentId

        let isOrderSuccess = order?.status === ORDER_STATUS.SUCCESSFUL
        let isPaymentPending = paymentObj?.status === PAYMENT_STATUS.PENDING
        let isPaymentFailed = paymentObj?.status === PAYMENT_STATUS.FAILED
        let isPaymentSuccess = paymentObj?.status === PAYMENT_STATUS.SUCCESS


        return res.status(HttpStatus.OK).send({
            status: constants.SUCCESS,
            isPaymentPending, isPaymentFailed, isPaymentSuccess, isOrderSuccess
        });

    } catch (err: any) {
        logger.error('GetOrderPaymentStatus error', err);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CompleteLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.body;
        if (!orderId) { next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST)); return; }

        if (isBatchedOrderId(String(orderId))) {
            const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
            if (!orders || orders.length === 0) {
                next(new AppError('Orders not found', HttpStatus.NOT_FOUND));
                return;
            }

            const paymentData = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
            if (!paymentData) {
                next(new AppError('Payment record not found', HttpStatus.NOT_FOUND));
                return;
            }

            if (paymentData.status !== PAYMENT_STATUS.SUCCESS) {
                const orderIds = orders.map((o: any) => String(o._id));
                await updateOrdersByIds(orderIds, { status: ORDER_STATUS.FAILED });
                const transactions = await getTransactionsByOrderIds(orderIds);
                for (const tx of transactions) {
                    await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
                }
                next(new AppError('Payment failed', HttpStatus.PAYMENT_REQUIRED));
                return;
            }

            const orderIds = orders.map((o: any) => String(o._id));
            await updateOrdersByIds(orderIds, { status: ORDER_STATUS.SUCCESSFUL });
            const transactions = await getTransactionsByOrderIds(orderIds);
            for (const tx of transactions) {
                await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.SUCCESS });
            }

            scheduleReconcileRecordOnly(orders[0]?.investorId as any);

            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, isOrderComplete: true });
        }


        let transaction = await getTransactionByOrderId(String(orderId));

        let payment: any = transaction?.paymentId;
        if (!payment) {
            next(new AppError('Payment record not found', HttpStatus.NOT_FOUND));
            return;
        }

        let isPaymentSuccessful = false
        if (payment && payment.status === PAYMENT_STATUS.SUCCESS) {
            isPaymentSuccessful = true;
        }

        if (!transaction) {
            next(new AppError('Transaction not found', HttpStatus.NOT_FOUND));
            return;
        }

        if (!isPaymentSuccessful) {
            await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED });
            next(new AppError('Payment failed', HttpStatus.PAYMENT_REQUIRED));
            return;
        }
        try {

            const updatedOrder = await updateOrderById(String(orderId), { status: ORDER_STATUS.SUCCESSFUL });

            // update transaction status
            await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.SUCCESS });

        } catch (e: any) {
            logger.error('Error updating transaction or holdings for tx', { txId: String(transaction._id), error: e });
        }
        scheduleReconcileRecordOnly(transaction?.investorId as any);
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, isOrderComplete: true });
    } catch (error: any) {
        logger.error('CompleteOrderAfterPayment error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const RetryLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            return res.status(HttpStatus.BAD_REQUEST).send({ message: 'Missing orderId' });
        }

        const tx = await getTransactionByOrderId(String(orderId));
        if (!tx) {
            next(new AppError('No transactions found for order', HttpStatus.BAD_REQUEST));
            return;
        }

        const mfPurchaseReferenceId = String(tx?.mfPurchaseReferenceId || "");
        if (!mfPurchaseReferenceId) {
            return res.status(HttpStatus.BAD_REQUEST).send({ message: 'Order has no FP purchase reference — cannot retry' });
        }

        try {
            const respData = await retryMFPurchase(mfPurchaseReferenceId);
            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.PENDING });
            await updateOrderById(String(orderId), { status: ORDER_STATUS.PENDING, errorCode: null });
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId, transactionId: tx._id, remote: respData });
        } catch (err: any) {
            logger.error('Retry MF order call failed', err.response?.data || err.message || err);
            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED });
            next(new AppError('Retry failed with third party', HttpStatus.BAD_GATEWAY));
        }
    } catch (error: any) {
        logger.error('RetryPurchase error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export { CreateLumpsumPurchase, CreatePayment, GetOrderReviewStatus, CreateBatchLumpsumOrder, OrderConsentUpdation, CompleteLumpsumOrder, RetryLumpsumPurchase, GetOrderStatus };
