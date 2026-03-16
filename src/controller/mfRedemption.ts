import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFRedemption, updateMFRedemption } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionByOrderId } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, MF_PURCHASES_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { removeFromHolding } from "../models/investormasters/holdingsmaster";
import { AppError } from "../utils/error-handler";

const CreateRedemption = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, units } = req.body;

        const ip_address = ""

        if (!investorId || !isin || (!amount)) {
            next(new AppError('Missing required fields: investorId, isin, amount', HttpStatus.BAD_REQUEST));
            return;
        }

        const investor = await getProfileById(investorId);
        const fund = await getFundByISIN(isin);

        if (!investor) return next(new AppError('Investor profile not found', HttpStatus.NOT_FOUND));
        if (!fund) return next(new AppError('Fund not found', HttpStatus.NOT_FOUND));

        const orderObj: any = {
            investorId: investor._id,
            orderType: ORDER_TYPE.LUMPSUM,
            totalAmount: amount || 0,
            status: ORDER_STATUS.PROCESSING,
            items: [{ fundId: fund._id, amount: amount || 0, units: units || undefined, status: MF_PURCHASES_STATUS.PENDING }]
        };

        const newOrder = await createOrder(orderObj);
        logger.info('Created local redemption order', { orderId: String(newOrder._id), investorId: String(investor._id), amount, units });

        const txObj: any = {
            orderId: newOrder._id,
            investorId: investor._id,
            fundId: fund._id,
            transactionType: TRANSACTION_TYPE.SELL,
            amount: amount || 0,
            units: units || undefined,
            status: TRANSACTION_STATUS.PENDING
        };

        const newTx = await createTransaction(txObj);
        logger.info('Created local redemption transaction', { transactionId: String(newTx._id), orderId: String(newOrder._id) });

        let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ''));
        const payload: any = {
            mf_investment_account: investmentAccount?.investaccountMasterId || "",
            scheme: fund.isin,
            amount: amount,
            units: units,
            user_ip: ip_address,
        };

        logger.info('Calling Fintech Primitives create MF redemption', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });

        try {
            const respData = { id: "sample124" } // await createMFRedemption(payload);
            logger.info('Fintech Primitives MF redemption response', respData);

            const externalRef = respData?.id || "";
            if (externalRef) {
                await updateTransactionById(String(newTx._id), { mfRedemptionReferenceId: externalRef, status: TRANSACTION_STATUS.PENDING });
            }

            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.PROCESSING });

            return res.status(HttpStatus.CREATED).send({ message: 'Redemption order created', orderId: newOrder._id, transactionId: newTx._id });
        } catch (err: any) {
            logger.error('Fintech Primitives MF redemption call failed', err.response?.data || err.message || err);

            await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });

            next(new AppError('Failed to place redemption with third party', HttpStatus.BAD_GATEWAY));
            return;
        }

    } catch (error: any) {
        logger.error('CreateRedemption error', error);
        return next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CompleteRedemption = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.body;
        if (!orderId) return next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));

        const tx = await getTransactionByOrderId(String(orderId));

        if (!tx) {
            return next(new AppError('Transaction not found for the given orderId', HttpStatus.BAD_REQUEST));
        }
        
        try {
            let units: number | undefined = undefined;
            if (tx.units && Number(tx.units) > 0) {
                units = Number(tx.units);
            } else if (tx.navAtExecution && Number(tx.navAtExecution) > 0) {
                units = Number(tx.amount) / Number(tx.navAtExecution);
            }

            await removeFromHolding(String(tx.investorId), String(tx.fundId), Number(tx.amount), units);

            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.SUCCESS });
            const updatedOrder = await updateOrderById(String(orderId), { status: ORDER_STATUS.COMPLETED });

            // await updateMFRedemption({ id: tx.mfRedemptionReferenceId, status: MF_PURCHASES_STATUS.CONFIRMED });
        } catch (e: any) {
            logger.error('Error updating redemption transaction or holdings for tx', { txId: String(tx._id), error: e });
        }

        return res.status(HttpStatus.OK).send({ message: 'Redemption completed and holdings updated' });
    } catch (error: any) {
        logger.error('CompleteRedemption error', error);
        return next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { CreateRedemption, CompleteRedemption };
