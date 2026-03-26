import e, { Request, Response, NextFunction } from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import { createWebhooksEvent, getEventByMasterId } from "../models/webhooksevent";
import { getMandateByReferenceId, updateMandateActive } from "../models/transactionmasters/mandatemaster";
import fintechPrimitives from "../constants/fintech-primitives";

export const MANDATE_EVENTS = {
    MANDATE_CREATED: "mandate.created",
    MANDATE_RECEIVED: "mandate.received",
    MANDATE_SUBMITTED: "mandate.submitted",
    MANDATE_APPROVED: "mandate.approved",
    MANDATE_REJECTED: "mandate.rejected",
    MANDATE_CANCELLED: "mandate.cancelled"
}

export const MANDE_EVENTS_URL = [
    { event: MANDATE_EVENTS.MANDATE_APPROVED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
    { event: MANDATE_EVENTS.MANDATE_REJECTED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
    { event: MANDATE_EVENTS.MANDATE_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
]

const handleMandateApproved = async (mandateId: string) => {
    // Implement logic to update mandate status in your database, notify user, etc.
    console.log("Handling mandate approved event for mandate ID:", mandateId);
    
    await updateMandateActive(mandateId);
}

const handleMandateRejected = async (mandateId: string) => {
    // Implement logic to update mandate status in your database, notify user, etc.
    console.log("Handling mandate rejected event for mandate ID:", mandateId);
    // Example: Update mandate status in DB
    // await updateMandateStatus(mandateId, "rejected");
}

export const HandleWebhookEventMandate = async (req: Request, res: Response, next: NextFunction) => {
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
        await createWebhooksEvent({
            webhooksMasterId: id,
            type, eventTime: time,
            eventData: {
                id: data?.object?.id || "",
                status: data?.object?.mandate_status || ""
            }
        })

        let mandate = await getMandateByReferenceId(data?.object?.mandate_ref);

        switch (type) {
            case MANDATE_EVENTS.MANDATE_APPROVED:
                await handleMandateApproved(String(mandate?._id));
                break;
            case MANDATE_EVENTS.MANDATE_REJECTED:
                await handleMandateRejected(String(mandate?._id));
                break;
        }

        console.log("Received Mandate Webhook:", type, id, data);
    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle mandate webhook", HttpStatus.BAD_REQUEST));
    }
}