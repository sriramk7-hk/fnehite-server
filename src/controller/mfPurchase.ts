import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFOrder, generateUniqueBundleOrderId, getMFOrder, updateMFOrder } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getOrderById } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionById, getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN, getFundByBundleId } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, PAYMENT_STATUS } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createPayment, updatePayment, getPaymentById, getLastestPaymentByOrderId } from "../models/transactionmasters/paymentsmaster";
import { TRANSACTION_PLAN_STATUS } from "../enums/transaction";
import { TransformSIPOrders } from "../logic/orders";
import { createPaymentMaster } from "../utils/transactions/payment";
import fintechPrimitives from "../constants/fintech-primitives";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { getBankAccountByMasterId } from "../models/investormasters/bankaccountmaster";
import { addMinutesWithOptions } from "date-fns/fp";
import { InitiateMFLumpsumPurchase, FinalizeLocalOrderRecords, ProcessBatchLumpsumOrder } from "../logic/mutualfunds";


const CreateLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount } = req.body;
        const ip_address = req.headers.client_ip as string;

        if (!investorId || !isin || !amount) {
            next(new AppError("Missing required fields: investorId, isin, amount", HttpStatus.BAD_REQUEST));
            return;
        }

        let lumpsumOrder = await InitiateMFLumpsumPurchase({ investorId, isin, amount, ipAddress: ip_address || "" })                                                                                                                       

        let localOrder = {} as any
        if (lumpsumOrder) {
            localOrder = await FinalizeLocalOrderRecords(lumpsumOrder.apiResponse, { fundInternalId: lumpsumOrder.fundId, investorInternalId: investorId })
        }
        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: localOrder?.orderId, transactionId: localOrder?.transactionId });

    } catch (error: any) {
        logger.error('CreateLumpsumPurchase error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CreateBatchLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { investorId, bundleId, totalAmount } = req.body
    const ip_address = req.headers.client_ip as string;

    try {

        let bundle = await getFundByBundleId(bundleId)
        let uniqueBundleOrderId = generateUniqueBundleOrderId()

        if (bundle?.bundleConstituents && bundle.bundleConstituents.length) {

            let orders = [] as any;

            let investmentAmount = parseInt(totalAmount)

            bundle.bundleConstituents.map((val: any) => {
                orders.push({
                    isin: val?.fundId?.isin,
                    amount: investmentAmount * (val.percentage / 100)
                })
            })

            await ProcessBatchLumpsumOrder(orders, { ip_address, investorId, bundleId, uniqueBundleOrderId })
 
            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, uniqueBundleOrderId, bundleId });
        }

        next(new AppError('Bundle Not Found', HttpStatus.BAD_REQUEST));
    } catch (err: any) {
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

        const order = await getOrderById(String(orderId));
        if (!order) {
            next(new AppError('Order not found', HttpStatus.NOT_FOUND));
            return;
        }

        let isReviewCompleted = order.status === ORDER_STATUS.PENDING;

        let orderDetails = {
            amount: parseFloat(String(order.totalAmount)),
        }
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId, isReviewCompleted: isReviewCompleted, orderDetails });

    } catch (error: any) {
        logger.error('GetOrderReviewStatus error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const OrderConsentUpdation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));
            return;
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

        let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(String(order.investorId));
        let emailMaster = await getOneEmailMasterByInvestorId(String(order.investorId));

        await updateMFOrder({ 
            id: transaction?.mfPurchaseReferenceId,
            consent: {
                email: emailMaster?.email,
                isd_code: fintechPrimitives.INDIAN_ISD_CODE,
                mobile: phoneNumberMaster?.phoneNumber
            }
        });

        await updateOrderById(String(orderId), { isConsentUpdated: true });

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });

    } catch (error: any) {
        logger.error('OrderConsentUpdation error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CreatePayment = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, transactionId, paymentMethod } = req.body;

        let order = await getOrderById(String(orderId));
        if (!order) {
            next(new AppError('Order not found', HttpStatus.NOT_FOUND));
            return;
        }

        let paymentObj = await getLastestPaymentByOrderId(String(orderId));
        if (paymentObj && paymentObj.status === PAYMENT_STATUS.PENDING) {
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, tokenUrl: paymentObj.tokenUrl });
        } else if (paymentObj && paymentObj.status === PAYMENT_STATUS.SUCCESS) {
            next(new AppError('Payment already completed for this order', HttpStatus.BAD_REQUEST));
            return;
        }

        let transaction = await getTransactionById(String(transactionId));

        let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(String(order.investorId));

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


        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, 
            isPaymentPending, isPaymentFailed, isPaymentSuccess, isOrderSuccess
        });

    } catch (err: any) {
        logger.error('GetOrderPaymentStatus error', err);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CompleteLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, transactionId } = req.body;
        if (!orderId) { next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST)); return; }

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
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, isOrderComplete: true });
    } catch (error: any) {
        logger.error('CompleteOrderAfterPayment error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const RetryLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, ip_address } = req.body;
        if (!orderId) {
            return res.status(HttpStatus.BAD_REQUEST).send({ message: 'Missing orderId' });
        }

        // Fetch order and related transaction
        const tx = await getTransactionByOrderId(String(orderId));
        if (!tx) {
            next(new AppError('No transactions found for order', HttpStatus.BAD_REQUEST));
            return;
        }

        // Fetch investor and fund
        const investor = await getProfileById(String(tx?.investorId));
        const fund = await getFundByISIN(String(tx?.fundId));
        if (!investor) return res.status(HttpStatus.NOT_FOUND).send({ message: 'Investor profile not found' });
        if (!fund) return res.status(HttpStatus.NOT_FOUND).send({ message: 'Fund not found' });

        let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ''));
        const payload = {
            mf_investment_account: investmentAccount?.investaccountMasterId || "",
            scheme: fund.isin,
            amount: tx.amount,
            user_ip: ip_address
        };

        logger.info('Retrying Fintech Primitives MF order', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
        try {
            const respData = await createMFOrder(payload);
            logger.info('Fintech Primitives MF order retry response', respData);
            const externalRef = respData?.id || "";
            if (externalRef) {
                await updateTransactionById(String(tx._id), { mfPurchaseReferenceId: externalRef, status: TRANSACTION_STATUS.PENDING });
            }
            await updateOrderById(String(orderId), { status: ORDER_STATUS.SUBMITTED });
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
