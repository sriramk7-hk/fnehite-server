import { CHECKOUT_GROUP_KIND, CONSENT_TYPE, ORDER_TYPE, SIP_CANCELLATION_CODE, TRANSACTION_PLAN_STATUS } from '../enums/transaction';
import express from "express";
import HttpStatus from "http-status";
import constants from "../constants";
import fintechPrimitives from "../constants/fintech-primitives";

import { resolveExecutionInvestor } from "../logic/execution-investor";
import { TransformSIPOrders } from "../logic/orders";
import { loadPaymentOrders } from '../logic/payment-orders';
import { FinalizeLocalSIPRecords, InitiateSIPPurchase, ProcessBatchSIPOrder } from "../logic/purchase-plan";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";
import { assertConsentValid } from "../logic/transaction-consent";
import CheckoutGroup from '../models/checkout-group';
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import PaymentOperation from '../models/payment-operation';
import { getOrderById, getSIPOrdersForPlans, getSIPPlanOrdersForInvestor, updateOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { AppError } from "../utils/error-handler";
import { logger } from "../utils/logger";
import { cancelPurchasePlanSIP, updatePurchasePlanSIP } from "../utils/purchases/mfpurchases";

const CreateSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, mandateId, frequency, startDate, totalInstallments, goalId, installmentDay } = req.body;
        if (!investorId || !isin || !amount || !frequency || !startDate || !totalInstallments) {
            next(new AppError("Missing required fields: investorId, isin, amount, frequency, startDate, totalInstallments", HttpStatus.BAD_REQUEST));
            return;
        }

        const ip_address = req.headers.client_ip as string;

        let sipOrder = await InitiateSIPPurchase({
            amount, frequency, investorId, isin, mandateId, totalInstallments, ipAddress: ip_address, installmentDay, startDate
        })

        let localSIPOrder = {} as any;

        if (sipOrder) {
            await PaymentOperation.updateOne({ _id: res.locals.paymentOperationId }, { $set: { providerResponse: {
                kind: CHECKOUT_GROUP_KIND.SIP, remote: sipOrder.apiResponse, metadata: { investorInternalId: sipOrder.investorInternalId,
                    executionInvestorInternalId: sipOrder.executionInvestorInternalId, fundInternalId: sipOrder.fundInternalId,
                    mandateId, frequency, totalInstallments, installmentDay, goalId },
            } } });
            localSIPOrder = await FinalizeLocalSIPRecords(sipOrder.apiResponse, {
                investorInternalId: sipOrder.investorInternalId,
                executionInvestorInternalId: (sipOrder as any).executionInvestorInternalId,
                fundInternalId: sipOrder.fundInternalId,
                mandateId,
                frequency,
                totalInstallments, installmentDay,
                goalId,
            })
            scheduleReconcileRecordOnly(sipOrder.investorInternalId as any);
        }

        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, orderId: localSIPOrder?.orderId });

    } catch (error: any) {
        if (error instanceof AppError) return next(error);
        logger.error('BuySIP error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

const CreateBatchSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { investorId, orders, mandateId, goalId } = req.body
    const ip_address = req.headers.client_ip as string;

    try {

        const result = await ProcessBatchSIPOrder(orders, { mandateId, investorId, ip_address, goalId })

        scheduleReconcileRecordOnly(investorId);

        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, ...result });

    } catch (err: any) {
        if (err instanceof AppError) return next(err);
        logger.error('CreateBatchLumpsumPurchase error', err);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const PurchasePlanConsentUpdation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, consentId } = req.body;
        const orders = await loadPaymentOrders(String(orderId));
        if (!orders.length || orders.some(o => o.orderType !== 'SIP')) throw new AppError('SIP plans not found', 404);
        const group = await CheckoutGroup.findById(String(orderId));
        if (group && !group.acceptedAt) throw new AppError('Review your selection first', 409);
        await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.SIP, investorId: String(orders[0]!.investorId),
            ...(group ? { uniqueBundleOrderId: String(orderId) } : { orderId: String(orderId) }) });
        for (const order of orders) {
            if (order.isConsentUpdated) continue;
            if (order.transactionPlanStatus !== 'review_completed') throw new AppError('SIP review is still pending', 409);
            const { executionInvestorId } = await resolveExecutionInvestor(String(order.investorId));
            const phone = await getOnePhoneNumberMasterByInvestorProfileId(executionInvestorId);
            const email = await getOneEmailMasterByInvestorId(executionInvestorId);
            await updatePurchasePlanSIP({ id: order.mfPurchasePlanReferenceId, state: 'confirmed', consent: {
                email: email?.email, mobile: phone?.phoneNumber, isd_code: fintechPrimitives.INDIAN_ISD_CODE,
            } });
            await updateOrderById(String(order._id), { isConsentUpdated: true });
        }
        res.send({ status: constants.SUCCESS });
    } catch (error) { next(error); }
};

const GetSIPForInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId }: { investorId: string } = req.params as any;

        let sipPlans = await getSIPPlanOrdersForInvestor(investorId);

        let sipOrders = await getSIPOrdersForPlans(sipPlans.map((plan: any) => String(plan._id)))

        let transactionsBasedOnOrders = await getTransactionsByOrderIds(sipOrders.map((order: any) => String(order._id)));

        let transformedOrders = TransformSIPOrders(sipPlans, sipOrders, transactionsBasedOnOrders);

        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, sipOrders: transformedOrders });

    } catch (error: any) {
        if (error instanceof AppError) return next(error);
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
        if (error instanceof AppError) return next(error);
        logger.error('CancelSIP error', error);
        next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export { CancelSIP,CreateBatchSIP,CreateSIP,GetSIPForInvestors,PurchasePlanConsentUpdation };
