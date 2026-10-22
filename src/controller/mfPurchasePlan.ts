import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { AppError } from "../utils/error-handler";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { createBatchPurchasePlanSIP, updatePurchasePlanSIP, cancelPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getSIPPlanOrdersForInvestor, getSIPOrdersForPlans, getOrderById } from "../models/transactionmasters/ordermaster";
import { ORDER_TYPE, PAYMENT_METHODS, TRANSACTION_PLAN_STATUS, SIP_CANCELLATION_CODE, CONSENT_TYPE } from "../enums/transaction";
import { assertConsentValid } from "../logic/transaction-consent";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import constants from "../constants";
import { getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { TransformSIPOrders } from "../logic/orders";
import { SIP_FREQUENCY } from "../enums/funds";
import { getMandateById } from "../models/transactionmasters/mandatemaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { InitiateSIPPurchase, FinalizeLocalSIPRecords, ProcessBatchSIPOrder } from "../logic/purchase-plan";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";
import { resolveExecutionInvestor } from "../logic/execution-investor";

const CreateSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, mandateId, frequency, startDate, totalInstallments, goalId, installmentDay } = req.body;
        if (!investorId || !isin || !amount || !frequency || !startDate || !totalInstallments) {
            next(new AppError("Missing required fields: investorId, isin, amount, frequency, startDate, totalInstallments", HttpStatus.BAD_REQUEST));
            return;
        }

        const ip_address = req.headers.client_ip as string;

        let sipOrder = await InitiateSIPPurchase({
            amount, frequency, investorId, isin, mandateId, totalInstallments, ipAddress: ip_address, installmentDay
        })

        let localSIPOrder = {} as any;

        if (sipOrder) {
            localSIPOrder = await FinalizeLocalSIPRecords(sipOrder.apiResponse, {
                investorInternalId: sipOrder.investorInternalId,
                executionInvestorInternalId: (sipOrder as any).executionInvestorInternalId,
                fundInternalId: sipOrder.fundInternalId,
                mandateId,
                frequency,
                totalInstallments,
                goalId,
            })
            scheduleReconcileRecordOnly(sipOrder.investorInternalId as any);
        }

        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: localSIPOrder?.orderId });

    } catch (error: any) {
        logger.error('BuySIP error', error);
        if (error instanceof AppError) return next(error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

const CreateBatchSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { investorId, orders, mandateId, goalId } = req.body
    const ip_address = req.headers.client_ip as string;

    try {

        await ProcessBatchSIPOrder(orders, { mandateId, investorId, ip_address, goalId })

        scheduleReconcileRecordOnly(investorId);

        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS });


    } catch (err: any) {
        logger.error('CreateBatchLumpsumPurchase error', err);
        if (err instanceof AppError) return next(err);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const PurchasePlanConsentUpdation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, consentId } = req.body;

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

        try {
            await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.SIP, orderId: String(orderId) });
        } catch (consentErr: any) {
            await updateOrderById(String(orderId), {
                transactionPlanStatus: TRANSACTION_PLAN_STATUS.CANCELLED,
                'sipDetails.isActive': false,
                errorCode: 'consent_not_verified',
            });
            if (order.mfPurchasePlanReferenceId) {
                try {
                    await cancelPurchasePlanSIP({
                        id: order.mfPurchasePlanReferenceId,
                        cancellation_code: SIP_CANCELLATION_CODE.CUSTOM_REASON,
                        cancellation_reason: 'consent_not_verified',
                    });
                } catch (e: any) {
                    logger.error('Failed to cancel FP purchase plan after consent failure', e);
                }
            }
            return next(consentErr);
        }

        // Trust resolveExecutionInvestor as the source of truth — it inspects the profile's
        // recordOnly flag at call time, so it self-heals SIP orders that were persisted with
        // an incorrect executedByInvestorId (e.g. minor's id) by an earlier code path.
        const { executionInvestorId } = await resolveExecutionInvestor(String(order.investorId));
        const contactInvestorId = String(executionInvestorId);
        let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(contactInvestorId);
        let emailMaster = await getOneEmailMasterByInvestorId(contactInvestorId);

        if (!phoneNumberMaster?.phoneNumber && !emailMaster?.email) {
            next(new AppError(
                `No email/phone on file for holder ${contactInvestorId}. If this is a record-only minor, the guardian's profile is missing contacts.`,
                HttpStatus.PRECONDITION_FAILED,
            ));
            return;
        }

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

        scheduleReconcileRecordOnly(order.investorId as any);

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

        let transactionsBasedOnOrders = await getTransactionsByOrderIds(sipOrders.map((order: any) => String(order._id)));

        let transformedOrders = TransformSIPOrders(sipPlans, sipOrders, transactionsBasedOnOrders);

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, sipOrders: transformedOrders });

    } catch (error: any) {
        logger.error('GetSIPForInvestors error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};


const CancelSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId }: { orderId: string } = req.params as any;
        const { cancellationCode, cancellationReason } = req.body as { cancellationCode?: string; cancellationReason?: string };

        if (!orderId) {
            next(new AppError("Missing orderId", HttpStatus.BAD_REQUEST));
            return;
        }

        const allowedCodes = Object.values(SIP_CANCELLATION_CODE) as string[];
        if (!cancellationCode || !allowedCodes.includes(cancellationCode)) {
            next(new AppError("Invalid or missing cancellationCode", HttpStatus.BAD_REQUEST));
            return;
        }
        if (cancellationCode === SIP_CANCELLATION_CODE.CUSTOM_REASON && !cancellationReason) {
            next(new AppError("cancellationReason is required when cancellationCode is 'custom_reason'", HttpStatus.BAD_REQUEST));
            return;
        }

        const order = await getOrderById(orderId);
        if (!order) {
            next(new AppError("SIP order not found", HttpStatus.NOT_FOUND));
            return;
        }
        if (order.orderType !== ORDER_TYPE.SIP || !order.mfPurchasePlanReferenceId) {
            next(new AppError("Order is not an SIP purchase plan", HttpStatus.BAD_REQUEST));
            return;
        }

        const nonCancellable: string[] = [
            TRANSACTION_PLAN_STATUS.CANCELLED,
            TRANSACTION_PLAN_STATUS.COMPLETED,
            TRANSACTION_PLAN_STATUS.FAILED,
        ];
        if (order.transactionPlanStatus && nonCancellable.includes(order.transactionPlanStatus)) {
            next(new AppError(`SIP cannot be cancelled in state '${order.transactionPlanStatus}'`, HttpStatus.BAD_REQUEST));
            return;
        }

        await cancelPurchasePlanSIP({
            id: order.mfPurchasePlanReferenceId,
            cancellation_code: cancellationCode,
            ...(cancellationCode === SIP_CANCELLATION_CODE.CUSTOM_REASON ? { cancellation_reason: cancellationReason } : {}),
        });

        await updateOrderById(orderId, {
            transactionPlanStatus: TRANSACTION_PLAN_STATUS.CANCELLED,
            "sipDetails.isActive": false,
        });

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, orderId });
    } catch (error: any) {
        logger.error('CancelSIP error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export { CreateSIP, GetSIPForInvestors, PurchasePlanConsentUpdation, CreateBatchSIP, CancelSIP };
