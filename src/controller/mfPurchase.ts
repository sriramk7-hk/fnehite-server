import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFOrder, updateMFOrder } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionsByOrderId } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, MF_PURCHASES_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { addToHolding } from "../models/investormasters/holdingsmaster";

const CreateLumpsumPurchase = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, ip_address } = req.body;

        if (!investorId || !isin || !amount) {
            return res.status(HttpStatus.BAD_REQUEST).send({ message: 'Missing required fields: investorId, isin, amount' });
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
            items: [{ fundId: fund._id, amount: amount, status: MF_PURCHASES_STATUS.PENDING }]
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
            const respData = await createMFOrder(payload);
            logger.info('Fintech Primitives MF order response', respData);

            // Update local transaction/order with external reference if provided
            const externalRef = respData?.id || "";
            if (externalRef) {
                await updateTransactionById(String(newTx._id), { mfPurchaseReferenceId: externalRef, status: TRANSACTION_STATUS.PENDING });
            }

            // Depending on API response, set order status
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.PROCESSING });

            return res.status(HttpStatus.CREATED).send({ message: 'Order created', orderId: newOrder._id, transactionId: newTx._id, remote: respData });
        } catch (err: any) {
            logger.error('Fintech Primitives MF order call failed', err.response?.data || err.message || err);

            // Mark local records as failed
            await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });

            return res.status(HttpStatus.BAD_GATEWAY).send({ message: 'Failed to place order with third party', details: err.response?.data || err.message || err });
        }

    } catch (error: any) {
        logger.error('CreateLumpsumPurchase error', error);
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: 'Internal Server Error' });
    }
}

const CompleteOrder = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, paymentId } = req.body;
        if (!orderId) return res.status(HttpStatus.BAD_REQUEST).send({ message: 'Missing orderId' });

        // 1. Update order status to COMPLETED and set paymentId if provided
        const updatedOrder = await updateOrderById(String(orderId), { status: ORDER_STATUS.COMPLETED, paymentId: paymentId || undefined });

        // 2. Fetch related transactions and mark them SUCCESS and update holdings
        const txs = await getTransactionsByOrderId(String(orderId));

        for (const tx of txs) {
            try {
                // compute units if possible
                let units: number | undefined = undefined;
                if (tx.units && Number(tx.units) > 0) {
                    units = Number(tx.units);
                } else if (tx.navAtExecution && Number(tx.navAtExecution) > 0) {
                    units = Number(tx.amount) / Number(tx.navAtExecution);
                }

                // update holding: add invested amount and units (if computed)
                await addToHolding(String(tx.investorId), String(tx.fundId), Number(tx.amount), units);

                // update transaction status
                await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.SUCCESS });

                await updateMFOrder({ id: tx.mfPurchaseReferenceId, status: MF_PURCHASES_STATUS.CONFIRMED });
            } catch (e: any) {
                logger.error('Error updating transaction or holdings for tx', { txId: String(tx._id), error: e });
            }
        }
        

        return res.status(HttpStatus.OK).send({ message: 'Order completed and holdings updated', order: updatedOrder });
    } catch (error: any) {
        logger.error('CompleteOrderAfterPayment error', error);
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: 'Internal Server Error' });
    }
}

export { CreateLumpsumPurchase, CompleteOrder };
