import { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import OrderModel, { updateOrderByMfPurchasePlanId } from "../models/transactionmasters/ordermaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { TRANSACTION_PLAN_STATUS } from "../enums/transaction";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";

export const PURCHASE_PLAN_EVENTS = {
    MF_PURCHASE_PLAN_CREATED: "mf_purchase_plan.created",
    MF_PURCHASE_PLAN_ACTIVATED: "mf_purchase_plan.activated",
    MF_PURCHASE_PLAN_CANCELLED: "mf_purchase_plan.cancelled",
    MF_PURCHASE_PLAN_FAILED: "mf_purchase_plan.failed",
    MF_PURCHASE_PLAN_COMPLETED: "mf_purchase_plan.completed",
    MF_PURCHASE_PLAN_SUBMITTED: "mf_purchase_plan.submitted",
    MF_PURCHASE_PLAN_CONFIRMED: "mf_purchase_plan.confirmed",
    MF_PURCHASE_PLAN_REVIEW_COMPLETED: "mf_purchase_plan.review_completed"
}

export const PURCHASE_PLAN_EVENTS_URL = [
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CREATED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_ACTIVATED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_FAILED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_COMPLETED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_SUBMITTED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CONFIRMED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN },
    { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_REVIEW_COMPLETED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE_PLAN }
]

const handlePurchasePlanUpdate = async (purchasePlanId: string, purchasePlanObj: any) => {
    let transactionPlanStatus = purchasePlanObj?.state || "";
    let updateObj: Record<string, any> = { transactionPlanStatus };

    if (transactionPlanStatus === TRANSACTION_PLAN_STATUS.ACTIVE) {
        updateObj["sipDetails.isActive"] = true
        updateObj["sipDetails.activationDate"] = purchasePlanObj?.activated_at
        updateObj["sipDetails.nextInstallmentDate"] = purchasePlanObj?.next_installment_date
        updateObj["sipDetails.startDate"] = purchasePlanObj?.start_date
        updateObj["sipDetails.endDate"] = purchasePlanObj?.end_date
    }
    await updateOrderByMfPurchasePlanId(purchasePlanId, updateObj);

    try {
        const parent = await OrderModel.findOne({ mfPurchasePlanReferenceId: purchasePlanId }).lean();
        if (parent?.investorId) scheduleReconcileRecordOnly(parent.investorId as any);
    } catch (_) { /* best-effort */ }
}


export const HandleWebhookEventPurchasePlan = async (req: Request, res: Response, next: NextFunction) => {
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

        switch (type) {
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CREATED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_ACTIVATED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_COMPLETED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CONFIRMED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_REVIEW_COMPLETED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_FAILED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
            case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CANCELLED:
                await handlePurchasePlanUpdate(purchaseId, purchaseObject);
                break;
        }

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle purchase plan webhook", HttpStatus.BAD_REQUEST));
    }
}