import OrderModel from "../models/transactionmasters/ordermaster";
import { parseScheduledOn, purchaseAllocationUpdates } from "../logic/purchase-allocation";
import { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import { updateOrderById, getOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionByMfPurchaseReferenceId, updateTransactionById } from "../models/transactionmasters/transactionmaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { ORDER_STATUS, ORDER_TYPE, TRANSACTION_STATUS, PAYMENT_STATUS, FAILURE_CODES } from "../enums/transaction";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { addToHolding, updateHoldingsFolio } from "../models/investormasters/holdingsmaster";
import { increaseGoalCurrentAmount } from "../models/investormasters/goalmaster";
import { updatePayment } from "../models/transactionmasters/paymentsmaster";
import redisClient from "../utils/redis";
import constants from "../constants";
import { logger } from "../utils/logger";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";

export const PURCHASE_EVENTS = {
    MF_PURCHASE_CREATED: "mf_purchase.created",
    MF_PURCHASE_CONFIRMED: "mf_purchase.confirmed",
    MF_PURCHASE_SUBMITTED: "mf_purchase.submitted",
    MF_PURCHASE_SUCCESSFUL: "mf_purchase.successful",
    MF_PURCHASE_FAILED: "mf_purchase.failed",
    MF_PURCHASE_CANCELLED: "mf_purchase.cancelled",
    MF_PURCHASE_REVERSED: "mf_purchase.reversed",
    MF_PURCHASE_REVIEW_COMPLETED: "mf_purchase.review_completed"
}

export const PURCHASE_EVENTS_URL = [
    { event: PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_SUCCESSFUL, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_REVERSED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_FAILED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE }
]

const handlePurchaseUpdate = async (purchaseId: string, purchaseObj: any, eventType: string) => {
    let status = purchaseObj?.state || "";
    let updateObj: Record<string, any> = { status };
    const scheduledOn = parseScheduledOn(purchaseObj?.scheduled_on);
    if (scheduledOn) updateObj.scheduledOn = scheduledOn;
    let transaction = await getTransactionByMfPurchaseReferenceId(purchaseId);
    let folioNumber = purchaseObj?.folio_number
    let isin = purchaseObj?.scheme
    let amount = purchaseObj?.amount
    console.log("STATUS", status)
    if (transaction) {
        if (status === ORDER_STATUS.FAILED) {
            updateObj.errorCode = purchaseObj?.failure_code || "Unknown error";
            await updateTransactionById(String(transaction?._id), { status: TRANSACTION_STATUS.FAILED });
            const paymentFailureCodes = [FAILURE_CODES.PAYMENT_FAILED_BY_USER, FAILURE_CODES.PAYMENT_FAILURE];
            if (paymentFailureCodes.includes(purchaseObj?.failure_code) && transaction?.paymentId) {
                await updatePayment(String(transaction.paymentId), { status: PAYMENT_STATUS.FAILED, errorReason: "Payment failed" });
            }
        } else if (status === ORDER_STATUS.SUCCESSFUL) {
            let fund = await getFundByISIN(isin)
            // update holding: add invested amount and units (if computed)
            let order = await getOrderById(String(transaction.orderId))
            if (eventType === PURCHASE_EVENTS.MF_PURCHASE_SUCCESSFUL &&
                order?.orderType === ORDER_TYPE.LUMPSUM && order.isSIPPlanOrder !== true) {
                const allocation = purchaseAllocationUpdates(purchaseObj);
                Object.assign(updateObj, allocation.updates);
                if (allocation.invalidFields.length) {
                    logger.warn("Skipped invalid purchase allocation fields", {
                        purchaseId, orderId: String(transaction.orderId), fields: allocation.invalidFields,
                    });
                }
            }
            if (order?.isLinkedToGoal) {
                await increaseGoalCurrentAmount(String(order?.goalId), Number(transaction.amount));
            } else if (order?.isSIPPlanOrder) {
                let plan = await getOrderById(String(order?.sipPlanOrderId))
                if (plan?.isLinkedToGoal) {
                    await increaseGoalCurrentAmount(String(plan?.goalId), Number(transaction.amount));
                }
            }

            console.log("UPDATED HOLDINGS")
            await addToHolding(String(transaction.investorId), String(transaction.fundId), Number(transaction.amount), 0);
            await updateHoldingsFolio(String(fund?._id), String(transaction?.investorId), folioNumber, amount)
            await updateTransactionById(String(transaction?._id), { folioNumber, status: TRANSACTION_STATUS.SUCCESS });

            try {
                const investorId = String(transaction.investorId);
                await redisClient.del(`${constants.REDIS_CACHE_KEY_HEADER.SCHEME_WISE_RETURNS}:${investorId}`);
                await redisClient.del(`${constants.REDIS_CACHE_KEY_HEADER.INVESTMENT_ACCOUNT_WISE_RETURNS}:${investorId}`);
            } catch (cacheErr) {
                logger.error("Failed to invalidate returns cache after successful purchase", cacheErr);
            }
        }

        if (purchaseObj?.consent?.email) {
            updateObj.isConsentUpdated = true
        }
        const terminal = [ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.FAILED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REVERSED];
        if (!terminal.includes(status)) {
            const excluded = status === ORDER_STATUS.SUBMITTED ? terminal : [...terminal, ORDER_STATUS.SUBMITTED];
            await OrderModel.updateOne({
                _id: transaction.orderId, status: { $nin: excluded },
            }, { $set: updateObj });
        } else {
            await updateOrderById(String(transaction.orderId), updateObj);
        }

        scheduleReconcileRecordOnly(transaction.investorId as any);
    }
}


export const HandleWebhookEventPurchases = async (req: Request, res: Response, next: NextFunction) => {
    let { type, id, data, time } = req.body as any;
    if (!type || !id || !data) {
        next(new AppError("Invalid webhook payload", HttpStatus.BAD_REQUEST));
        return;
    }

    try {
        let existingEvent = await getEventByMasterId(id);
        if (existingEvent) {
            next(new AppError("Event already processed", HttpStatus.BAD_REQUEST));
            return;
        }

        let purchaseObject = data?.object || {};
        let purchaseId = purchaseObject?.id || "";
        let purchaseStatus = purchaseObject?.state || "";
        await createWebhooksEvent({
            webhooksMasterId: id,
            type, eventTime: time,
            eventData: {
                id: purchaseId,
                status: purchaseStatus
            }
        })

        console.log("PURCHASE EVENT", purchaseObject)

        switch (type) {
            case PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED:
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_CREATED:
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED:
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED:
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_FAILED:
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_SUCCESSFUL:
                console.log("################Purchase Success#############");
                await handlePurchaseUpdate(purchaseId, purchaseObject, type);
                break;
        }

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle purchase webhook", HttpStatus.BAD_REQUEST));
    }
}
