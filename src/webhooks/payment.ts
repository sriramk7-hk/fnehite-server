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

// Keep every entry point on the durable, retryable lifecycle inbox.
export { ReceivePaymentEvent as HandleWebhookEventPayment } from "../logic/payment-events";
