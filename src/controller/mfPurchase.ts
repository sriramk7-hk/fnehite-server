import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFOrder, getMFOrder, updateMFOrder, createPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getSIPOrdersForInvestor, getOrderById } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionById, getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, PAYMENT_STATUS } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { addToHolding } from "../models/investormasters/holdingsmaster";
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

const CreateLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount } = req.body;
        const ip_address = req.headers.client_ip;

        if (!investorId || !isin || !amount) {
            next(new AppError("Missing required fields: investorId, isin, amount", HttpStatus.BAD_REQUEST));
            return;
        }

            // Fetch local records
        const investor = await getProfileById(investorId);
        const fund = await getFundByISIN(isin);

        if (!investor) return res.status(HttpStatus.NOT_FOUND).send({ message: 'Investor profile not found' });
        if (!fund) return res.status(HttpStatus.NOT_FOUND).send({ message: 'Fund not found' });

        // Create local order
        const orderObj: any = {
            investorId: investor._id,
            orderType: ORDER_TYPE.LUMPSUM,
            totalAmount: amount,
            status: ORDER_STATUS.UNDER_REVIEW,
            items: [{ fundId: fund._id, amount: amount }]
        };

        const newOrder = await createOrder(orderObj);
        logger.info('Created local order', { orderId: String(newOrder._id), investorId: String(investor._id), amount });

        // Create local transaction(s)
        const txObj: any = {
            orderId: newOrder._id,
            investorId: investor._id,
            fundId: fund._id,
            transactionType: TRANSACTION_TYPE.BUY,
            amount: amount,
            status: TRANSACTION_STATUS.PENDING
        };

        const newTx = await createTransaction(txObj);
        logger.info('Created local transaction', { transactionId: String(newTx._id), orderId: String(newOrder._id) });

        let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ''));
        const payload: any = {
            mf_investment_account: investmentAccount?.investaccountMasterId || "",
            scheme: fund.isin,
            amount: amount,
            user_ip: ip_address,
        };

        try {
            const respData = await createMFOrder(payload);  // { id: "order_12345", old_id: 1 }

            // Update local transaction/order with external reference if provided
            const externalRef = respData?.id || "";
            const oldExternalRef = respData?.old_id || 0;
            if (externalRef) {
                await updateTransactionById(String(newTx._id), { mfPurchaseReferenceId: externalRef, mfPurchaseOldReferenceId: oldExternalRef });
            }
            
            await updateOrderById(String(newOrder._id), { status: respData?.state }); 

            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: newOrder._id, transactionId: newTx._id });
        } catch (err: any) {
            logger.error('Fintech Primitives MF order call failed', err.response?.data || err.message || err);

            // Mark local records as failed
            await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });

            next(new AppError('Failed to place order with third party', HttpStatus.BAD_GATEWAY));
            return;
        }

    } catch (error: any) {
        logger.error('CreateLumpsumPurchase error', error);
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
            // update holding: add invested amount and units (if computed)
            await addToHolding(String(transaction.investorId), String(transaction.fundId), Number(transaction.amount), 0);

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

const CreateSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, mandateId, frequency, startDate, totalInstallments } = req.body;
        if (!investorId || !isin || !amount || !frequency || !startDate || !totalInstallments) {
            next(new AppError("Missing required fields: investorId, isin, amount, frequency, startDate, totalInstallments", HttpStatus.BAD_REQUEST));
            return;
        }

        const ip_address = req.headers.client_ip;

        console.log("IP Address from headers:", ip_address);

        // Fetch local records
        const investor = await getProfileById(investorId);
        const fund = await getFundByISIN(isin);
        if (!investor) return next(new AppError('Investor profile not found', HttpStatus.NOT_FOUND));
        if (!fund) return next(new AppError('Fund not found', HttpStatus.NOT_FOUND));

        // Create local order
        const orderObj: any = {
            investorId: investor._id,
            orderType: ORDER_TYPE.SIP,
            totalAmount: amount,
            transactionPlanStatus: TRANSACTION_PLAN_STATUS.CREATED,
            sipDetails: {
                frequency,
                startDate,
                totalInstallments,
                filledInstallments: 0,
                mandateId
            },
            items: [{ fundId: fund._id, amount: amount }]
        };
        const newOrder = await createOrder(orderObj);
        logger.info('Created local SIP order', { orderId: String(newOrder._id), investorId: String(investor._id), amount })

        let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ''));
        const payload: any = {
            mf_investment_account: investmentAccount?.investaccountMasterId || "",
            scheme: fund.isin,
            amount: amount,
            frequency,
            systematic: true,
            number_of_installments: totalInstallments,
            installment_day: 1,
            auto_generate_installments: true,
            user_ip: ip_address
        };

        logger.info('Calling Fintech Primitives create SIP order', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
        try {
            const respData = { id: "sample12442", state: TRANSACTION_PLAN_STATUS.CREATED } // await createPurchasePlanSIP(payload);
            logger.info('Fintech Primitives SIP order response', respData);
            await updateOrderById(String(newOrder._id), { transactionPlanStatus: respData?.state });
            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: newOrder._id, remote: respData });
        } catch (err: any) {
            logger.error('Fintech Primitives SIP order call failed', err.response?.data || err.message || err);
            await updateOrderById(String(newOrder._id), { transactionPlanStatus: TRANSACTION_PLAN_STATUS.FAILED });
            next(new AppError('Failed to place SIP order with third party', HttpStatus.BAD_GATEWAY));
        }
    } catch (error: any) {
        logger.error('BuySIP error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

const GetSIPForInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId }: { investorId: string } = req.params as any;
        
        let sipOrders = await getSIPOrdersForInvestor(investorId);
        let transactionsBasedOnOrders = await getTransactionsByOrderIds(sipOrders.map((order: any) => String(order._id)));

        let transformedOrders = TransformSIPOrders(sipOrders, transactionsBasedOnOrders);

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, sipOrders: transformedOrders });

    } catch (error: any) {
        logger.error('GetSIPForInvestors error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};


export { CreateLumpsumPurchase, CreatePayment, GetOrderReviewStatus, OrderConsentUpdation, CompleteLumpsumOrder, RetryLumpsumPurchase, CreateSIP, GetSIPForInvestors, GetOrderStatus };
