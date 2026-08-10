import { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import { updateOrderById } from "../models/transactionmasters/ordermaster";
import { getTransactionByMfPurchaseReferenceId, updateTransactionById, getTransactionByMfRedemptionReferenceId } from "../models/transactionmasters/transactionmaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { ORDER_STATUS, TRANSACTION_STATUS } from "../enums/transaction";
import { removeFromHolding } from "../models/investormasters/holdingsmaster";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";

export const REDEMPTION_EVENTS = {
    MF_REDEMPTION_CREATED: "mf_redemption.created",
    MF_REDEMPTION_CONFIRMED: "mf_redemption.confirmed",
    MF_REDEMPTION_SUBMITTED: "mf_redemption.submitted",
    MF_REDEMPTION_SUCCESSFUL: "mf_redemption.successful",
    MF_REDEMPTION_FAILED: "mf_redemption.failed",
    MF_REDEMPTION_CANCELLED: "mf_redemption.cancelled",
    MF_REDEMPTION_REVERSED: "mf_redemption.reversed",
}

export const REDEMPTION_EVENTS_URL = [
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_SUBMITTED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_CONFIRMED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_CREATED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_REVERSED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_FAILED, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION },
    { event: REDEMPTION_EVENTS.MF_REDEMPTION_SUCCESSFUL, url: fintechPrimitives.WEBHOOKS_URLS.REDEMPTION }
]

const handleRedemptionUpdate = async (redemptionId: string, redemptionObj: any) => {
    let status = redemptionObj?.state || "";
    let updateObj: Record<string, any> = { status };
    let transaction = await getTransactionByMfRedemptionReferenceId(redemptionId);
    if (transaction) {
        await removeFromHolding(String(transaction.investorId), String(transaction.fundId), Number(transaction.amount), 0);
        await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.SUCCESS });
        await updateOrderById(String(transaction.orderId), updateObj);

        scheduleReconcileRecordOnly(transaction.investorId as any);
    }
}


export const HandleWebhookEventRedemption = async (req: Request, res: Response, next: NextFunction) => {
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

        let redemptionObject = data?.object || {};
        let redemptionId = redemptionObject?.id || "";
        let redemptionStatus = redemptionObject?.state || "";
        await createWebhooksEvent({
            webhooksMasterId: id,
            type, eventTime: time,
            eventData: {
                id: redemptionId,
                status: redemptionStatus
            }
        })

        console.log("PURCHASE EVENT", redemptionObject)

        switch (type) {
            case REDEMPTION_EVENTS.MF_REDEMPTION_SUBMITTED:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
            case REDEMPTION_EVENTS.MF_REDEMPTION_CREATED:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
            case REDEMPTION_EVENTS.MF_REDEMPTION_CONFIRMED:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
            case REDEMPTION_EVENTS.MF_REDEMPTION_SUCCESSFUL:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
            case REDEMPTION_EVENTS.MF_REDEMPTION_FAILED:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
            case REDEMPTION_EVENTS.MF_REDEMPTION_REVERSED:
                await handleRedemptionUpdate(redemptionId, redemptionObject);
                break;
        }

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle purchase webhook", HttpStatus.BAD_REQUEST));
    }
}