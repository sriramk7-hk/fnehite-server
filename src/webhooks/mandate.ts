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

// Keep every entry point on the durable, retryable lifecycle inbox.
export { ReceivePaymentEvent as HandleWebhookEventMandate } from "../logic/payment-events";
