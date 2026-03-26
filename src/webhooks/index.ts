import express from "express";
import { HandleWebhookEventMandate } from "./mandate";
import { HandleWebhookEventPurchases } from "./purchases";
import { HandleWebhookEventPayment } from "./payment";
import { HandleWebhookEventRedemption } from "./redemptions";
import { VerifyFPSignatureWebhook } from "../middleware/verify-webhook";

export const InitializeWebhooks = (): express.Router => {
    const router = express.Router()
    router.post("/mandate", VerifyFPSignatureWebhook, HandleWebhookEventMandate)
    router.post("/purchase", VerifyFPSignatureWebhook, HandleWebhookEventPurchases)
    router.post("/payment", VerifyFPSignatureWebhook, HandleWebhookEventPayment)
    router.post("/redemption", VerifyFPSignatureWebhook, HandleWebhookEventRedemption)
    return router;
}