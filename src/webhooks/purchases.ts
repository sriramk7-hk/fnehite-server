import { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import { updateOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionByMfPurchaseReferenceId } from "../models/transactionmasters/transactionmaster";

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

const handlePurchaseStatusUpdate = async (purchaseId: string, status: string) => {
    let transaction = await getTransactionByMfPurchaseReferenceId(purchaseId);
    if (transaction) {
        await updateOrderById(String(transaction._id), { status });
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

        let purchaseId = data?.object?.id || "";
        let purchaseStatus = data?.object?.state || "";
        await createWebhooksEvent({
            webhooksMasterId: id,
            type, eventTime: time,
            eventData: {
                id: purchaseId,
                status: purchaseStatus
            }
        })

        console.log("PURCHASE EVENT DATA", data?.object)

        switch (type) {
            case PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED:
                await handlePurchaseStatusUpdate(purchaseId, purchaseStatus);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_CREATED:
                await handlePurchaseStatusUpdate(purchaseId, purchaseStatus);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED:
                await handlePurchaseStatusUpdate(purchaseId, purchaseStatus);
                break;
            case PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED:
                await handlePurchaseStatusUpdate(purchaseId, purchaseStatus);
                break;
        }

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle purchase webhook", HttpStatus.BAD_REQUEST));
    }
}