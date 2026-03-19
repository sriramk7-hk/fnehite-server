import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFOrder, updateMFOrder, createPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getSIPOrdersForInvestor } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionById, getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, MF_PURCHASES_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, PAYMENT_STATUS } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { addToHolding } from "../models/investormasters/holdingsmaster";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createPayment } from "../models/transactionmasters/paymentsmaster";
import { TRANSACTION_PLAN_STATUS } from "../enums/transaction";
import { TransformSIPOrders } from "../logic/orders";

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
            status: ORDER_STATUS.PROCESSING,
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
            user_ip: ip_address
        };

        logger.info('Calling Fintech Primitives create MF order', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });

        try {
            const respData = { id: "order_12345", old_id: 1 } // await createMFOrder(payload);
            logger.info('Fintech Primitives MF order response', respData);

            // Update local transaction/order with external reference if provided
            const externalRef = respData?.id || "";
            const oldExternalRef = respData?.old_id || 0;
            if (externalRef) {
                await updateTransactionById(String(newTx._id), { mfPurchaseReferenceId: externalRef, mfPurchaseOldReferenceId: oldExternalRef, status: TRANSACTION_STATUS.PENDING });
            }

            // Depending on API response, set order status
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.PROCESSING });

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

const CompleteLumpsumOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, transactionId, paymentMethod, paymentStatus } = req.body;
        if (!orderId) { next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST)); return; }

        let isPaymentSuccessful = paymentStatus === PAYMENT_STATUS.SUCCESS;


        const tx = await getTransactionById(String(transactionId));
        if (!tx) {
            next(new AppError('Transaction not found', HttpStatus.NOT_FOUND));
            return;
        }

        let payment = await createPayment({
            orderId: tx.orderId,
            investorId: tx.investorId,
            bankAccountId: null, // This can be extended to accept bank account details
            paymentMethod: paymentMethod,
            amount: tx.amount,
            status: isPaymentSuccessful ? PAYMENT_STATUS.SUCCESS : PAYMENT_STATUS.FAILED,
            paidAt: new Date()
        });

        if (!isPaymentSuccessful) {
            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED, paymentId: payment._id });
            await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED });
            next(new AppError('Payment failed', HttpStatus.PAYMENT_REQUIRED));
            return;
        }
        try {

            const updatedOrder = await updateOrderById(String(orderId), { status: ORDER_STATUS.COMPLETED });
            // update holding: add invested amount and units (if computed)
            await addToHolding(String(tx.investorId), String(tx.fundId), Number(tx.amount), 0);

            // update transaction status
            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.SUCCESS, paymentId: payment._id });

            await updateMFOrder({ id: tx.mfPurchaseReferenceId, status: MF_PURCHASES_STATUS.CONFIRMED });
        } catch (e: any) {
            logger.error('Error updating transaction or holdings for tx', { txId: String(tx._id), error: e });
        }
        

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS });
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
            await updateOrderById(String(orderId), { status: ORDER_STATUS.PROCESSING });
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
            status: ORDER_STATUS.PROCESSING,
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
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.PROCESSING, transactionPlanStatus: respData?.state });
            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: newOrder._id, remote: respData });
        } catch (err: any) {
            logger.error('Fintech Primitives SIP order call failed', err.response?.data || err.message || err);
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });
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


export { CreateLumpsumPurchase, CompleteLumpsumOrder, RetryLumpsumPurchase, CreateSIP, GetSIPForInvestors };
