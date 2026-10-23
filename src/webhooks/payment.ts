import { acknowledgePurchasePayment } from "../logic/purchase-payment";
import { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import { getPaymentByMasterId, updatePaymentFromWebhook } from "../models/transactionmasters/paymentsmaster";
import { PAYMENT_STATUS } from "../enums/transaction";
import fintechPrimitives from "../constants/fintech-primitives";

export const PAYMENT_EVENTS = {
    PAYMENT_PENDING: "payment.pending",
    PAYMENT_SUBMITTED: "payment.submitted",
    PAYMENT_SUCCESS: "payment.success",
    PAYMENT_FAILED: "payment.failed",
    PAYMENT_REJECTED: "payment.rejected",
    PAYMENT_INITIATED: "payment.initiated",
    PAYMENT_APPROVED: "payment.approved"
}

export const PAYMENT_EVENTS_URL = [
    { event: PAYMENT_EVENTS.PAYMENT_PENDING, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_SUBMITTED, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_SUCCESS, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_FAILED, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_REJECTED, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_INITIATED, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
    { event: PAYMENT_EVENTS.PAYMENT_APPROVED, url: fintechPrimitives.WEBHOOKS_URLS.PAYMENT },
]

// PAYMENT STATUS FROM THIRD PARTY IS UPPERCASE, BUT IN OUR SYSTEM STATUS IS IN LOWERCASE. SO CONVERTING TO LOWERCASE BEFORE UPDATING

const handlePaymentUpdate = async (paymentId: number, object: Record<string, any>) => {
    let status = object.status.toLowerCase();
    let updateObj: Record<string, any> = { status };
    let payment = await getPaymentByMasterId(paymentId);

    console.log(object)
    if (payment) {
        if (status === PAYMENT_STATUS.FAILED) {
            updateObj.errorReason = object.failed_reason || "Payment failed";
        }
        if (payment.status === PAYMENT_STATUS.SUCCESS && status !== PAYMENT_STATUS.SUCCESS) return;
        const updatedPayment = await updatePaymentFromWebhook(String(payment._id), updateObj);
        await acknowledgePurchasePayment(updatedPayment);
    }
}


export const HandleWebhookEventPayment = async (req: Request, res: Response, next: NextFunction) => {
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

        let paymentObject = data?.object || {};
        let purchaseId = paymentObject?.id || "";
        let purchaseStatus = paymentObject?.status?.toLowerCase() || "";
        await createWebhooksEvent({
            webhooksMasterId: id,
            type, eventTime: time,
            eventData: {
                id: purchaseId,
                status: purchaseStatus
            }
        })

        switch (type) {
            case PAYMENT_EVENTS.PAYMENT_APPROVED:
                await handlePaymentUpdate(purchaseId, paymentObject);
                break;
            case PAYMENT_EVENTS.PAYMENT_PENDING:
                await handlePaymentUpdate(purchaseId, paymentObject);
                break;
            case PAYMENT_EVENTS.PAYMENT_SUBMITTED:
                await handlePaymentUpdate(purchaseId, paymentObject);
                break;
            case PAYMENT_EVENTS.PAYMENT_SUCCESS:
                await handlePaymentUpdate(purchaseId, paymentObject);
                break;
        }

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle purchase webhook", HttpStatus.BAD_REQUEST));
    }
}