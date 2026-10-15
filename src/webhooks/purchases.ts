import fintechPrimitives from "../constants/fintech-primitives";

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

// Keep every entry point on the durable, retryable lifecycle inbox.
export { ReceivePaymentEvent as HandleWebhookEventPurchases } from "../logic/payment-events";
