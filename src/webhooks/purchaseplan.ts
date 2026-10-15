import fintechPrimitives from "../constants/fintech-primitives";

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

// Keep every entry point on the durable, retryable lifecycle inbox.
export { ReceivePaymentEvent as HandleWebhookEventPurchasePlan } from "../logic/payment-events";
