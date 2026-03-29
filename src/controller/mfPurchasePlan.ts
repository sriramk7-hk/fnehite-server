import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { AppError } from "../utils/error-handler";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { createPurchasePlanSIP, updatePurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getSIPPlanOrdersForInvestor, getSIPOrdersForPlans, getOrderById } from "../models/transactionmasters/ordermaster";
import { ORDER_TYPE, PAYMENT_METHODS, TRANSACTION_PLAN_STATUS } from "../enums/transaction";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import constants from "../constants";
import { getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { TransformSIPOrders } from "../logic/orders";
import { SIP_FREQUENCY } from "../enums/funds";
import { getMandateById } from "../models/transactionmasters/mandatemaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";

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
        const mandate = await getMandateById(mandateId);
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
            installment_day: frequency === SIP_FREQUENCY.DAILY ? null : 1,
            auto_generate_installments: true,
            user_ip: ip_address,
            payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
            payment_source: mandate?.mandateOldReferenceId
        };

        logger.info('Calling Fintech Primitives create SIP order', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
        try {
            const respData = await createPurchasePlanSIP(payload);
            logger.info('Fintech Primitives SIP order response', respData);
            await updateOrderById(String(newOrder._id), { transactionPlanStatus: respData?.state, mfPurchasePlanReferenceId: respData?.id });
            return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: newOrder._id });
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

const PurchasePlanConsentUpdation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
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

        if (order.isConsentUpdated) {
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
        }

        let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(String(order.investorId));
        let emailMaster = await getOneEmailMasterByInvestorId(String(order.investorId));

        await updatePurchasePlanSIP({ 
            id: order?.mfPurchasePlanReferenceId,
            state: TRANSACTION_PLAN_STATUS.CONFIRMED,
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

const GetSIPForInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId }: { investorId: string } = req.params as any;
        
        let sipPlans = await getSIPPlanOrdersForInvestor(investorId);

        let sipOrders = await getSIPOrdersForPlans(sipPlans.map((plan: any) => String(plan._id)))

        console.log("SIP Orders", sipOrders)
        let transactionsBasedOnOrders = await getTransactionsByOrderIds(sipOrders.map((order: any) => String(order._id)));

        let transformedOrders = TransformSIPOrders(sipPlans, sipOrders, transactionsBasedOnOrders);

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, sipOrders: transformedOrders });

    } catch (error: any) {
        logger.error('GetSIPForInvestors error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};


export { CreateSIP, GetSIPForInvestors, PurchasePlanConsentUpdation };